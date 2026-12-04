import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { EquineBodyPose } from "../equine-body-placement/EquineBodyPose";
import type { EquineStanceRows } from "./EquineStanceRows";
import { EquineStanceSupport } from "./EquineStanceSupport";

/*
 * The stance responses that travel, repeat or brace (`EquineStanceRows`): a
 * spin on the haunches, a run of crow hops and a set back against a rope. A
 * spin turns the whole horse about the middle of its hind hooves in increments,
 * each hoof stepping around in turn after the weight is on the other three, as
 * a step aside steps sideways; a run of crow hops repeats a small buck, each
 * hop leaving the forehand planted and the hindquarters lifted and set down
 * again. Both end where they finish: a spin facing its new heading, crow hops
 * standing as they began.
 */
export namespace EquineStanceMoves {
  /*
   * Plans one stance response from a state. The row dispatcher passes itself,
   * so a repeating response plans its unit without importing the dispatcher.
   */
  export type Planner = <Id extends string, D extends string>(
    body: EquineBodyPose.IPrepared<Id, D>,
    start: EquineStanceRows.IState,
    cue: AutoMovieArchetypeEquineStanceCue.Cue,
  ) => EquineStanceRows.IPlan;

  /*
   * The most a spin turns per increment, degrees: authored.
   */
  export const STEP: number = 15;

  /*
   * A stepping hoof's peak lift, metres: authored, the step aside's.
   */
  export const LIFT: number = 0.08;

  /*
   * The share of a hoof's step spent moving the weight before it lifts:
   * authored, the step aside's.
   */
  export const LOAD: number = 0.35;

  /*
   * A spin on the haunches or on the centre: the horse turns `degrees` about
   * the middle of its hind hooves, or of all four on the centre, in increments
   * of at most `STEP`, each increment stepping the outside fore, the inside
   * fore, the outside hind and the inside hind in turn around the pivot, the
   * trunk turning with them; the exit settles over the new anchors.
   * Parameter body: The prepared solver.
   * Parameter start: The state it starts from.
   * Parameter cue: The spin.
   * Returns: Its plan.
   */
  export function spin<Id extends string, D extends string>(
    body: EquineBodyPose.IPrepared<Id, D>,
    start: EquineStanceRows.IState,
    cue: AutoMovieArchetypeEquineStanceCue.ISpin,
  ): EquineStanceRows.IPlan {
    const increments: number = Math.max(
      1,
      Math.ceil(Math.abs(cue.degrees) / STEP),
    );
    const hinds: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      start.anchors.leftHind,
      start.anchors.rightHind,
    )(0.5);
    const pivot: IAutoMovieVector3 =
      cue.about === "centre"
        ? AutoMovieEngineVector3.prepareLerp(
            hinds,
            AutoMovieEngineVector3.prepareLerp(
              start.anchors.leftFore,
              start.anchors.rightFore,
            )(0.5),
          )(0.5)
        : hinds;
    function turned(k: number): AutoMovieArchetypeFrame.IMotion {
      return AutoMovieArchetypeFrame.turn(
        pivot,
        { x: 0, y: 1, z: 0 },
        (cue.degrees * k) / increments,
      );
    }
    function apply(
      motion: AutoMovieArchetypeFrame.IMotion,
      point: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        motion.translation,
        AutoMovieEngineQuaternion.rotateVector(motion.rotation, point),
      );
    }

    // A turn to the left (positive about up) steps the right side first, the outside of the turn.
    const outside: "left" | "right" = cue.degrees > 0 ? "right" : "left";
    const inside: "left" | "right" = outside === "left" ? "right" : "left";
    const order: readonly AutoMovieArchetypeQuadrupedBody.Limb[] = [
      `${outside}Fore`,
      `${inside}Fore`,
      `${outside}Hind`,
      `${inside}Hind`,
    ];
    const states: EquineStanceRows.IState[] = [start];
    const loads: AutoMovieArchetypeFrame.IMotion[] = [];
    for (let k: number = 0; k < increments; ++k) {
      const goal: AutoMovieArchetypeFrame.IMotion = turned(k + 1);
      const trunk: AutoMovieArchetypeFrame.IMotion =
        AutoMovieArchetypeFrame.chain(goal, start.trunk);
      for (const [j, limb] of order.entries()) {
        const before: EquineStanceRows.IState = states.at(-1)!;
        const loaded: AutoMovieArchetypeFrame.IMotion =
          EquineStanceSupport.moved(
            before.trunk,
            EquineStanceSupport.transfer(body, before, limb),
          );
        loads.push(loaded);
        states.push({
          trunk: EquineStanceSupport.prepareBlend(loaded, trunk)(
            (j + 1) / order.length,
          ),
          anchors: {
            ...before.anchors,
            [limb]: apply(goal, start.anchors[limb]),
          },
        });
      }
    }
    const end: EquineStanceRows.IState = {
      trunk: AutoMovieArchetypeFrame.chain(turned(increments), start.trunk),
      anchors: states.at(-1)!.anchors,
    };
    const steps: number = increments * order.length;
    const transfers: readonly ReturnType<typeof EquineStanceSupport.prepareBlend>[] =
      loads.map((motion: AutoMovieArchetypeFrame.IMotion, index: number) =>
        EquineStanceSupport.prepareBlend(states[index]!.trunk, motion),
      );
    const stepsOf: readonly ReturnType<typeof EquineStanceSupport.prepareBlend>[] =
      loads.map((motion: AutoMovieArchetypeFrame.IMotion, index: number) =>
        EquineStanceSupport.prepareBlend(motion, states[index + 1]!.trunk),
      );
    const settle: ReturnType<typeof EquineStanceSupport.prepareBlend> =
      EquineStanceSupport.prepareBlend(states.at(-1)!.trunk, end.trunk);
    const arcs: readonly ((share: number) => IAutoMovieVector3)[] = states.slice(0, -1).map(
      (before: EquineStanceRows.IState, index: number): (share: number) => IAutoMovieVector3 => {
        const limb: AutoMovieArchetypeQuadrupedBody.Limb =
          order[index % order.length]!;
        return EquineStanceSupport.prepareArc(
          before.anchors[limb],
          states[index + 1]!.anchors[limb],
          LIFT,
        );
      },
    );
    const piece: number = 1 / steps;
    const events: EquineStanceRows.IEvent[] = [];
    const timeOf: (travel: number) => number =
      AutoMovieEngineMotionSampling.prepareMinimumJerkTime();
    const { share: eased }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    for (let s: number = 0; s < steps; ++s) {
      const limb: AutoMovieArchetypeQuadrupedBody.Limb =
        order[s % order.length]!;
      events.push(
        {
          label: `${limb}Off`,
          entry: true,
          time: timeOf((s + LOAD) * piece),
        },
        {
          label: `${limb}On`,
          entry: true,
          time: timeOf((s + 1) * piece),
        },
      );
    }
    return {
      cue,
      start,
      end,
      keys: Array.from(
        { length: steps },
        (_: unknown, s: number): number => (s + (1 + LOAD) / 2) * piece,
      ).concat([1, 2]),
      events,
      goal: (share: number): EquineBodyPose.IGoal => {
        if (share >= 1)
          return {
            trunk: settle(share - 1),
            limbs: EquineStanceSupport.placed(end.anchors),
          };
        const s: number = Math.min(steps - 1, Math.floor(share / piece));
        const local: number = share / piece - s;
        const before: EquineStanceRows.IState = states[s]!;
        const limb: AutoMovieArchetypeQuadrupedBody.Limb =
          order[s % order.length]!;
        if (local <= LOAD)
          return {
            trunk: transfers[s]!(local / LOAD),
            limbs: EquineStanceSupport.placed(before.anchors),
          };
        const swing: number = eased(
          (local - LOAD) / (1 - LOAD),
        );
        const anchor: IAutoMovieVector3 = arcs[s]!(swing);
        return {
          trunk: stepsOf[s]!(swing),
          limbs: {
            ...EquineStanceSupport.placed(before.anchors),
            [limb]: { kind: "placed", anchor, fold: 0 },
          },
        };
      },
    };
  }

  /*
   * A run of crow hops: `count` small bucks of `pitch` one after another over
   * the entry, each lifting the hindquarters off the floor and setting them
   * down again with the forehand planted; the horse stands as it began from the
   * last hop on.
   * Parameter body: The prepared solver.
   * Parameter start: The state it starts from.
   * Parameter cue: The crow hops.
   * Parameter plan: The row dispatcher, which plans the single buck a hop
   * repeats.
   * Returns: Its plan.
   */
  export function crowHops<Id extends string, D extends string>(
    body: EquineBodyPose.IPrepared<Id, D>,
    start: EquineStanceRows.IState,
    cue: AutoMovieArchetypeEquineStanceCue.ICrowHops,
    plan: Planner,
  ): EquineStanceRows.IPlan {
    const hop: EquineStanceRows.IPlan = plan(body, start, {
      ...cue,
      kind: "buck",
    });
    const events: EquineStanceRows.IEvent[] = [];
    const timeOf: (travel: number) => number =
      AutoMovieEngineMotionSampling.prepareMinimumJerkTime();
    const { share: eased }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    // A buck event at entry time t falls where the buck's share is minimum-jerk(t); each hop reaches that share on its way up and again on its way down, rising events on the first and falling ones on the second, and the run's own entry clock is minimum-jerk too.
    for (let k: number = 0; k < cue.count; ++k)
      for (const event of hop.events) {
        const rise: number =
          Math.asin(
            Math.sqrt(
              eased(event.time),
            ),
          ) / Math.PI;
        events.push({
          label: event.label,
          entry: true,
          time: timeOf((k + (event.entry ? rise : 1 - rise)) / cue.count),
        });
      }

    // The run ends standing as it began; a state of its own, so the exit settles forward instead of replaying the hops.
    const end: EquineStanceRows.IState = { ...start };
    return {
      cue,
      start,
      end,
      keys: Array.from(
        { length: cue.count },
        (_: unknown, k: number): number => (k + 0.5) / cue.count,
      ).concat([1, 2]),
      events,
      goal: (share: number): EquineBodyPose.IGoal =>
        share >= 1
          ? EquineStanceSupport.still(end)
          : hop.goal(Math.sin(Math.PI * share * cue.count) ** 2),
    };
  }

  /*
   * A set back against a rope: the horse sits back on its hocks, the
   * hindquarters lowered by `pitch` about the shoulder joints while all four
   * hooves stay planted, holds, and stands up again as it began.
   * Parameter body: The prepared solver.
   * Parameter start: The state it starts from.
   * Parameter cue: The set back.
   * Returns: Its plan.
   */
  export function setBack<Id extends string, D extends string>(
    body: EquineBodyPose.IPrepared<Id, D>,
    start: EquineStanceRows.IState,
    cue: AutoMovieArchetypeEquineStanceCue.ISetBack,
  ): EquineStanceRows.IPlan {
    const shoulders: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        body.chains.leftFore[0]!,
        body.chains.rightFore[0]!,
      ),
      0.5,
    );
    const sat: AutoMovieArchetypeFrame.IMotion = AutoMovieArchetypeFrame.chain(
      EquineBodyPose.turn(
        cue.pitch,
        0,
        EquineBodyPose.point(start.trunk, shoulders),
        { x: 0, y: 0, z: 0 },
        EquineStanceSupport.heading(start.trunk),
      ),
      start.trunk,
    );
    const sit: ReturnType<typeof EquineStanceSupport.prepareBlend> =
      EquineStanceSupport.prepareBlend(start.trunk, sat);
    // It stands up as it began: a state of its own, so the exit returns forward over 1 to 2.
    const end: EquineStanceRows.IState = { ...start };
    return {
      cue,
      start,
      end,
      keys: [0.5, 1, 1.5, 2],
      events: [],
      goal: (share: number): EquineBodyPose.IGoal => ({
        trunk: sit(share <= 1 ? share : 2 - share),
        limbs: EquineStanceSupport.placed(start.anchors),
      }),
    };
  }
}
