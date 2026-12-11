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
} from "@automovie/interface";

import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { copyArchetypePose } from "../articulated-placement/copyArchetypePose";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { prepareEquineBodyPose } from "../equine-body-placement/prepareEquineBodyPose";
import type { IQuadrupedBarrelBar } from "../quadruped-anatomy/IQuadrupedBarrelBar";
import { findQuadrupedBarrel } from "../quadruped-anatomy/findQuadrupedBarrel";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import type { IEquineStanceArchetypeSpan } from "./IEquineStanceArchetypeSpan";
import type { IEquineStanceRowsEvent } from "./IEquineStanceRowsEvent";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { endpointEquineStanceArchetype } from "./endpointEquineStanceArchetype";
import { frameEquineStanceArchetype } from "./frameEquineStanceArchetype";
import { partEquineStanceArchetype } from "./partEquineStanceArchetype";
import { planEquineStanceRows } from "./planEquineStanceRows";
import { refuseEquineStanceArchetype } from "./refuseEquineStanceArchetype";
import { stillEquineStanceSupport } from "./stillEquineStanceSupport";

/** Play responses after a ride halts. */
export function afterEquineStanceArchetype<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
  ride: AutoMovieArchetypeRide.IRide<Id, D>,
  cues: readonly AutoMovieArchetypeEquineStanceCue.Cue[],
  body: IEquineBodyPosePrepared<Id, D> = requireStockArchetype(prepareEquineBodyPose(animal)),
): AutoMovieArchetypeRide.IRide<Id, D> {
  const halt: AutoMovieArchetypeRide.ISample<Id, D> = ride.at(ride.duration);
  const parts: readonly IAutoMovieModelPart[] = halt.archetype.parts;
  const trunkPart: IAutoMovieModelPart = partEquineStanceArchetype(
    parts,
    "trunk",
  );
  // The rig's origin is at the barrel's rear centre, while its drawn frame
  // is centred on the axis. The producer records the oval mesh's bar ends.
  const barrel: IQuadrupedBarrelBar | undefined =
    trunkPart.geometry.type !== "primitive" &&
    halt.archetype.record?.kind === "quadruped"
      ? findQuadrupedBarrel(halt.archetype, "trunk")
      : undefined;
  const trunk: IAutoMovieTransform =
    barrel === undefined
      ? frameEquineStanceArchetype(trunkPart)
      : { ...barrel.frame, translation: barrel.from };
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    trunk.rotation,
    AutoMovieEngineQuaternion.inverse(body.trunk.rotation),
  );
  let state: IEquineStanceRowsState = {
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
      leftFore: endpointEquineStanceArchetype(parts, "leftFore"),
      rightFore: endpointEquineStanceArchetype(parts, "rightFore"),
      leftHind: endpointEquineStanceArchetype(parts, "leftHind"),
      rightHind: endpointEquineStanceArchetype(parts, "rightHind"),
    },
  };
  const rest: IEquineStanceRowsState = state;
  const spans: IEquineStanceArchetypeSpan<Id, D>[] = [];
  let last: number = -Infinity;
  const ordered: readonly AutoMovieArchetypeEquineStanceCue.Cue[] = [...cues].sort(
    (
      p: AutoMovieArchetypeEquineStanceCue.Cue,
      q: AutoMovieArchetypeEquineStanceCue.Cue,
    ): number => p.from - q.from,
  );
  for (const [index, cue] of ordered.entries()) {
    if (cue.entry <= 0 || cue.hold < 0 || cue.exit <= 0 || cue.from < last)
      refuseEquineStanceArchetype(
        animal.archetype,
        "phases",
        cue.from,
        `the ${cue.kind} has malformed or overlapping phases`,
      );
    if (
      (cue.kind === "rear" || cue.kind === "buck") &&
      (cue.pitch <= 0 || cue.pitch >= 90)
    )
      refuseEquineStanceArchetype(
        animal.archetype,
        "pitch",
        cue.pitch,
        `a ${cue.kind} pitches the trunk between 0 and 90 degrees`,
      );
    if (
      cue.kind === "crowHops" &&
      (!Number.isInteger(cue.count) ||
        cue.count < 1 ||
        cue.pitch <= 0 ||
        cue.pitch >= 90)
    )
      refuseEquineStanceArchetype(
        animal.archetype,
        "count",
        cue.count,
        "crow hops are a whole number of hops from one, each pitching between 0 and 90 degrees",
      );
    if (
      cue.kind === "spin" &&
      (cue.degrees === 0 || Math.abs(cue.degrees) > 360)
    )
      refuseEquineStanceArchetype(
        animal.archetype,
        "degrees",
        cue.degrees,
        "a spin turns a nonzero amount up to a full turn either way",
      );
    if (cue.kind === "setBack" && (cue.pitch <= 0 || cue.pitch >= 45))
      refuseEquineStanceArchetype(
        animal.archetype,
        "pitch",
        cue.pitch,
        "a set back drops the hindquarters between 0 and 45 degrees",
      );
    if (cue.kind === "stepAside" && cue.width <= 0)
      refuseEquineStanceArchetype(
        animal.archetype,
        "width",
        cue.width,
        "a step aside steps a positive width",
      );
    if (
      (cue.kind === "capriole" || cue.kind === "courbette") &&
      cue.hold <= 0
    )
      refuseEquineStanceArchetype(
        animal.archetype,
        "hold",
        cue.hold,
        `a ${cue.kind} flies through a positive hold`,
      );
    if (cue.from < ride.duration && ride.plan.at(cue.from).speed > 0)
      refuseEquineStanceArchetype(
        animal.archetype,
        "from",
        cue.from,
        `the ${cue.kind} is asked for while the horse is moving`,
      );
    const plan: IEquineStanceRowsPlan = planEquineStanceRows(body, state, cue);
    let entryPose: AutoMovieArchetype<Id, D> | undefined;
    for (const share of plan.keys) {
      const admitted: AutoMovieArchetype<Id, D> = admit(share);
      if (share === 1) entryPose = admitted;
    }

    function admit(share: number): AutoMovieArchetype<Id, D> {
      try {
        return body.solve(plan.goal(share), halt.placement);
      } catch (error) {
        refuseEquineStanceArchetype(
          animal.archetype,
          cue.kind,
          share,
          `the ${cue.kind}'s pose at share ${share} is out of the rig's reach: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    // A hold that moves is admitted at its quarters too.
    const hold: IEquineStanceRowsPlan["hold"] = plan.hold;
    if (hold !== undefined)
      for (const quarter of [0.25, 0.5, 0.75])
        try {
          body.solve(hold(quarter * cue.hold), halt.placement);
        } catch (error) {
          refuseEquineStanceArchetype(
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
    const stood: IEquineStanceArchetypeSpan<Id, D>["stood"] =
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

  function prepareStanding(state: IEquineStanceRowsState): () => AutoMovieArchetype<Id, D> {
    try {
      const model: AutoMovieArchetype<Id, D> = body.solve(
        stillEquineStanceSupport(state),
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
    const span: IEquineStanceArchetypeSpan<Id, D> | undefined = spans[index];
    if (span === undefined || t < span.plan.cue.from) {
      // Between responses the stance stands where the last one ended.
      const stood: IEquineStanceArchetypeSpan<Id, D>["stood"] = spans[index - 1]?.stood;
      return stood === undefined ? ride.at(t) : sample(stood(), t);
    }
    const { plan, held, settle, end, entryPose }: IEquineStanceArchetypeSpan<Id, D> = span;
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
  const instants: AutoMovieArchetypeRide.IRideInstant[] = [
    ...ride.instants,
    ...spans.flatMap(({ plan, held, settle, end }: IEquineStanceArchetypeSpan<Id, D>): AutoMovieArchetypeRide.IRideInstant[] => {
      const cue: AutoMovieArchetypeEquineStanceCue.Cue = plan.cue;
      return [
        { time: cue.from, label: `${cue.kind}:entry` },
        { time: held, label: `${cue.kind}:hold` },
        { time: settle, label: `${cue.kind}:settle` },
        { time: end, label: `${cue.kind}:end` },
        ...plan.events.map(
          (
            event: IEquineStanceRowsEvent,
          ): AutoMovieArchetypeRide.IRideInstant => ({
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
  ].sort(
    (
      p: AutoMovieArchetypeRide.IRideInstant,
      q: AutoMovieArchetypeRide.IRideInstant,
    ): number => p.time - q.time,
  );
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
