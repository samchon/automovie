import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeRide } from "../core/AutoMovieArchetypeRide";
import { copyArchetypePose } from "../internal/articulated-placement/copyArchetypePose";
import type { AutoMovieArchetypeEquineStanceCue } from "./AutoMovieArchetypeEquineStanceCue";
import { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import { EquineBodyPose } from "../internal/equine-body-placement/EquineBodyPose";
import { EquineStanceRows } from "../internal/equine-footing/EquineStanceRows";
import { EquineStanceSupport } from "../internal/equine-footing/EquineStanceSupport";
import { QuadrupedBarrel } from "../internal/quadruped-anatomy/QuadrupedBarrel";

/**
 * An equid's standing performance after its ride halts: authored whole-body
 * responses played one after another over the halted stance.
 *
 * The halt is the base ride's own last sample, its grounded halt: its four hoof
 * endpoints are the stance's anchors and its trunk the stance's rest. Each
 * response is a row that gives a whole-body pose at each share of its entry,
 * held through its hold and played back through its exit, the settle; a step
 * aside ends standing where it stepped, and the next response starts from
 * there. A response requested while the base ride still moves is refused, as is
 * one whose pose a limb cannot reach or that puts a part under the floor, found
 * when the response is admitted at its key instants. Before a response, and
 * between responses, the sample is the stance at rest. The ride publishes each
 * response's `<kind>:entry`, `:hold`, `:settle` and `:end` and its support
 * events, such as `leftForeOff` and `leftForeOn`.
 */
export namespace AutoMovieArchetypeEquineStance {
  /**
   * Play responses after a ride halts.
   *
   * @param animal The equid at rest, as its producer built it.
   * @param ride Its ride, ending at a halt.
   * @param cues The responses, in time order, not overlapping.
   * @returns The ride continued by the stance.
   * @throws {AutoMovieArchetypeRefusal} For a response at a gait, overlapping
   *   or malformed phases, or a pose the rig cannot take.
   */
  export function after<Id extends string, D extends string>(
    animal: AutoMovieArchetype<Id, D>,
    ride: AutoMovieArchetypeRide.IRide<Id, D>,
    cues: readonly AutoMovieArchetypeEquineStanceCue.Cue[],
  ): AutoMovieArchetypeRide.IRide<Id, D> {
    const body: EquineBodyPose.IPrepared<Id, D> =
      EquineBodyPose.prepare(animal);
    const halt: AutoMovieArchetypeRide.ISample<Id, D> = ride.at(ride.duration);
    const parts: readonly IAutoMovieModelPart[] = halt.archetype.parts;
    const trunkPart: IAutoMovieModelPart = partOf(parts, "trunk");
    // The rig's origin is at the barrel's rear centre, while its drawn frame
    // is centred on the axis. The producer records the oval mesh's bar ends.
    const barrel: QuadrupedBarrel.IBar | undefined =
      trunkPart.geometry.type !== "primitive" &&
      halt.archetype.record?.kind === "quadruped"
        ? QuadrupedBarrel.find(halt.archetype, "trunk")
        : undefined;
    const trunk: IAutoMovieTransform =
      barrel === undefined
        ? frameOf(trunkPart)
        : { ...barrel.frame, translation: barrel.from };
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      trunk.rotation,
      AutoMovieEngineQuaternion.inverse(body.trunk.rotation),
    );
    let state: EquineStanceRows.IState = {
      trunk: {
        rotation,
        translation: AutoMovieEngineVector3.subtract(
          trunk.translation,
          AutoMovieEngineQuaternion.rotateVector(
            rotation,
            body.trunk.translation,
          ),
        ),
      },
      anchors: {
        leftFore: endpoint(parts, "leftFore"),
        rightFore: endpoint(parts, "rightFore"),
        leftHind: endpoint(parts, "leftHind"),
        rightHind: endpoint(parts, "rightHind"),
      },
    };
    const rest: EquineStanceRows.IState = state;
    const spans: ISpan<Id, D>[] = [];
    let last: number = -Infinity;
    const ordered: readonly AutoMovieArchetypeEquineStanceCue.Cue[] = [...cues].sort(
      (
        p: AutoMovieArchetypeEquineStanceCue.Cue,
        q: AutoMovieArchetypeEquineStanceCue.Cue,
      ): number => p.from - q.from,
    );
    for (const [index, cue] of ordered.entries()) {
      if (cue.entry <= 0 || cue.hold < 0 || cue.exit <= 0 || cue.from < last)
        refuse(
          animal.archetype,
          "phases",
          cue.from,
          `the ${cue.kind} has malformed or overlapping phases`,
        );
      if (
        (cue.kind === "rear" || cue.kind === "buck") &&
        (cue.pitch <= 0 || cue.pitch >= 90)
      )
        refuse(
          animal.archetype,
          "pitch",
          cue.pitch,
          `a ${cue.kind} pitches the trunk between 0 and 90 degrees`,
        );
      if (
        cue.kind === "crowHops" &&
        (cue.count < 1 || cue.pitch <= 0 || cue.pitch >= 90)
      )
        refuse(
          animal.archetype,
          "count",
          cue.count,
          "crow hops are a whole number of hops from one, each pitching between 0 and 90 degrees",
        );
      if (
        cue.kind === "spin" &&
        (cue.degrees === 0 || Math.abs(cue.degrees) > 360)
      )
        refuse(
          animal.archetype,
          "degrees",
          cue.degrees,
          "a spin turns a nonzero amount up to a full turn either way",
        );
      if (cue.kind === "setBack" && (cue.pitch <= 0 || cue.pitch >= 45))
        refuse(
          animal.archetype,
          "pitch",
          cue.pitch,
          "a set back drops the hindquarters between 0 and 45 degrees",
        );
      if (cue.kind === "stepAside" && cue.width <= 0)
        refuse(
          animal.archetype,
          "width",
          cue.width,
          "a step aside steps a positive width",
        );
      if (
        (cue.kind === "capriole" || cue.kind === "courbette") &&
        cue.hold <= 0
      )
        refuse(
          animal.archetype,
          "hold",
          cue.hold,
          `a ${cue.kind} flies through a positive hold`,
        );
      if (cue.from < ride.duration && ride.plan.at(cue.from).speed > 0)
        refuse(
          animal.archetype,
          "from",
          cue.from,
          `the ${cue.kind} is asked for while the horse is moving`,
        );
      const plan: EquineStanceRows.IPlan = EquineStanceRows.plan(
        body,
        state,
        cue,
      );
      let entryPose: AutoMovieArchetype<Id, D> | undefined;
      for (const share of plan.keys) {
        const admitted: AutoMovieArchetype<Id, D> = admit(share);
        if (share === 1) entryPose = admitted;
      }

      function admit(share: number): AutoMovieArchetype<Id, D> {
        try {
          return body.solve(plan.goal(share), halt.placement);
        } catch (error) {
          refuse(
            animal.archetype,
            cue.kind,
            share,
            `the ${cue.kind}'s pose at share ${share} is out of the rig's reach: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      }

      // A hold that moves is admitted at its quarters too.
      for (const quarter of plan.hold === undefined ? [] : [0.25, 0.5, 0.75])
        try {
          body.solve(plan.hold!(quarter * cue.hold), halt.placement);
        } catch (error) {
          refuse(
            animal.archetype,
            cue.kind,
            quarter,
            `the ${cue.kind}'s held motion at ${quarter} of its hold is out of the rig's reach: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      state = plan.end;
      const held: number = cue.from + cue.entry;
      const settle: number = held + cue.hold;
      last = settle + cue.exit;
      const stood: ISpan<Id, D>["stood"] =
        state !== rest && last < (ordered[index + 1]?.from ?? Infinity)
          ? prepareStanding(state)
          : undefined;
      spans.push({ plan, held, settle, end: last, entryPose, stood });
    }

    const jerk: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();

    // The first plan that has not ended at a second.
    const unended: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        spans.length,
        (index: number): number => spans[index]!.end,
      );

    function prepareStanding(state: EquineStanceRows.IState): () => AutoMovieArchetype<Id, D> {
      try {
        const model: AutoMovieArchetype<Id, D> = body.solve(
          EquineStanceSupport.still(state),
          halt.placement,
        );
        return () => copyArchetypePose(model);
      } catch (error) {
        // Only a request inside this standing gap observes its refusal.
        return () => {
          throw error;
        };
      }
    }

    function at(t: number): AutoMovieArchetypeRide.ISample<Id, D> {
      const index: number = unended(t);
      const span: ISpan<Id, D> | undefined = spans[index];
      if (span === undefined || t < span.plan.cue.from) {
        // Between responses the stance stands where the last one ended.
        const stood: ISpan<Id, D>["stood"] = spans[index - 1]?.stood;
        return stood === undefined ? ride.at(t) : sample(stood(), t);
      }
      const { plan, held, settle, end, entryPose }: ISpan<Id, D> = span;
      const cue: AutoMovieArchetypeEquineStanceCue.Cue = plan.cue;
      if (plan.hold !== undefined && t >= held && t < settle)
        return sample(body.solve(plan.hold(t - held), halt.placement), t);
      const share: number =
        plan.fixedGoal === true
          ? 1
          : t < held
            ? jerk.share((t - cue.from) / cue.entry)
            : t < settle
              ? 1
              : plan.end === plan.start
                ? jerk.share((end - t) / cue.exit)
                : 1 + jerk.share((t - settle) / cue.exit);
      return sample(
        share === 1 && entryPose !== undefined
          ? copyArchetypePose(entryPose)
          : body.solve(plan.goal(share), halt.placement),
        t,
      );
    }
    function sample(
      archetype: AutoMovieArchetype<Id, D>,
      t: number,
    ): AutoMovieArchetypeRide.ISample<Id, D> {
      return {
        archetype,
        placement: AutoMovieArchetypeFrame.copy(halt.placement),
        trajectory: ride.plan.at(t),
      };
    }
    const instants: Instant[] = [
      ...ride.instants,
      ...spans.flatMap(({ plan, held, settle, end }: ISpan<Id, D>): Instant[] => {
        const cue: AutoMovieArchetypeEquineStanceCue.Cue = plan.cue;
        return [
          { time: cue.from, label: `${cue.kind}:entry` },
          { time: held, label: `${cue.kind}:hold` },
          { time: settle, label: `${cue.kind}:settle` },
          { time: end, label: `${cue.kind}:end` },
          ...plan.events.map(
            (event: EquineStanceRows.IEvent): Instant => ({
              time: event.entry
                ? cue.from + event.time * cue.entry
                : plan.end === plan.start
                  ? settle + (1 - event.time) * cue.exit
                  : settle + event.time * cue.exit,
              label: event.label,
            }),
          ),
        ];
      }),
    ].sort((p: Instant, q: Instant): number => p.time - q.time);
    return {
      plan: ride.plan,
      duration: Math.max(ride.duration, last),
      instants,
      at,
      frame: (id: Id, t: number): IAutoMovieTransform => {
        const sample: AutoMovieArchetypeRide.ISample<Id, D> = at(t);
        return AutoMovieArchetypeFrame.compose(
          sample.placement,
          sample.archetype.affordance(id).frame,
        );
      },
    };
  }

  /*
   * A refusal of a response.
   */
  function refuse(
    archetype: string,
    axis: string,
    value: unknown,
    reason: string,
  ): never {
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype,
      axis,
      value,
      feasible: null,
      reason,
      fix: "Ask for the response at a halt, with positive entry and exit, not overlapping another, and within the rig's reach.",
    });
  }

  /*
   * A bar's start frame, the origin its rig link uses.
   */
  function frameOf(part: IAutoMovieModelPart): IAutoMovieTransform {
    const transform: IAutoMovieTransform = part.transform!;
    return {
      ...transform,
      translation: AutoMovieEngineVector3.subtract(
        transform.translation,
        AutoMovieEngineQuaternion.rotateVector(transform.rotation, {
          x: 0,
          y: height(part) / 2,
          z: 0,
        }),
      ),
    };
  }

  /*
   * A limb's terminal endpoint, the far end of its last bar.
   */
  function endpoint(
    parts: readonly IAutoMovieModelPart[],
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
  ): IAutoMovieVector3 {
    const pastern: IAutoMovieModelPart = partOf(
      parts,
      AutoMovieArchetypeQuadrupedBody.BONES[limb][3]!,
    );
    const frame: IAutoMovieTransform = frameOf(pastern);
    return AutoMovieEngineVector3.add(
      frame.translation,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
        x: 0,
        y: height(pastern),
        z: 0,
      }),
    );
  }

  /*
   * The part of an id, found where the halted model enters.
   */
  function partOf(
    parts: readonly IAutoMovieModelPart[],
    id: string,
  ): IAutoMovieModelPart {
    return parts.find((part: IAutoMovieModelPart): boolean => part.id === id)!;
  }

  /*
   * One response's phases on the film clock.
   */
  interface ISpan<Id extends string, D extends string> {
    plan: EquineStanceRows.IPlan;
    held: number;
    settle: number;
    end: number;
    entryPose: AutoMovieArchetype<Id, D> | undefined;
    stood: (() => AutoMovieArchetype<Id, D>) | undefined;
  }

  /*
   * A bar part's length.
   */
  function height(part: IAutoMovieModelPart): number {
    if (
      part.geometry.type === "primitive" &&
      (part.geometry.shape.type === "capsule" ||
        part.geometry.shape.type === "cylinder")
    )
      return part.geometry.shape.height;
    throw new Error(`equine part ${part.id} is not a capsule or cylinder bar`);
  }
}

/*
 * A named instant of a ride.
 */
type Instant = AutoMovieArchetypeRide.IRide<string, string>["instants"][number];
