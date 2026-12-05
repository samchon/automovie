import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineStanceRowsEvent } from "./IEquineStanceRowsEvent";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { movedEquineStanceSupport } from "./movedEquineStanceSupport";
import { placedEquineStanceSupport } from "./placedEquineStanceSupport";
import { prepareArcEquineStanceSupport } from "./prepareArcEquineStanceSupport";
import { prepareBlendEquineStanceSupport } from "./prepareBlendEquineStanceSupport";
import { transferEquineStanceSupport } from "./transferEquineStanceSupport";

import { EQUINE_STANCE_MOVES_STEP } from "./EQUINE_STANCE_MOVES_STEP";
import { EQUINE_STANCE_MOVES_LIFT } from "./EQUINE_STANCE_MOVES_LIFT";
import { EQUINE_STANCE_MOVES_LOAD } from "./EQUINE_STANCE_MOVES_LOAD";

/**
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
export function spinEquineStanceMoves<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineStanceCue.ISpin,
): IEquineStanceRowsPlan {
  const increments: number = Math.max(
    1,
    Math.ceil(Math.abs(cue.degrees) / EQUINE_STANCE_MOVES_STEP),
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
  const states: IEquineStanceRowsState[] = [start];
  const loads: AutoMovieArchetypeFrame.IMotion[] = [];
  for (let k: number = 0; k < increments; ++k) {
    const goal: AutoMovieArchetypeFrame.IMotion = turned(k + 1);
    const trunk: AutoMovieArchetypeFrame.IMotion =
      AutoMovieArchetypeFrame.chain(goal, start.trunk);
    for (const [j, limb] of order.entries()) {
      const before: IEquineStanceRowsState = states.at(-1)!;
      const loaded: AutoMovieArchetypeFrame.IMotion =
        movedEquineStanceSupport(
          before.trunk,
          transferEquineStanceSupport(body, before, limb),
        );
      loads.push(loaded);
      states.push({
        trunk: prepareBlendEquineStanceSupport(loaded, trunk)(
          (j + 1) / order.length,
        ),
        anchors: {
          ...before.anchors,
          [limb]: apply(goal, start.anchors[limb]),
        },
      });
    }
  }
  const end: IEquineStanceRowsState = {
    trunk: AutoMovieArchetypeFrame.chain(turned(increments), start.trunk),
    anchors: states.at(-1)!.anchors,
  };
  const steps: number = increments * order.length;
  const transfers: readonly ReturnType<typeof prepareBlendEquineStanceSupport>[] =
    loads.map((motion: AutoMovieArchetypeFrame.IMotion, index: number) =>
      prepareBlendEquineStanceSupport(states[index]!.trunk, motion),
    );
  const stepsOf: readonly ReturnType<typeof prepareBlendEquineStanceSupport>[] =
    loads.map((motion: AutoMovieArchetypeFrame.IMotion, index: number) =>
      prepareBlendEquineStanceSupport(motion, states[index + 1]!.trunk),
    );
  const settle: ReturnType<typeof prepareBlendEquineStanceSupport> =
    prepareBlendEquineStanceSupport(states.at(-1)!.trunk, end.trunk);
  const arcs: readonly ((share: number) => IAutoMovieVector3)[] = states.slice(0, -1).map(
    (before: IEquineStanceRowsState, index: number): (share: number) => IAutoMovieVector3 => {
      const limb: AutoMovieArchetypeQuadrupedBody.Limb =
        order[index % order.length]!;
      return prepareArcEquineStanceSupport(
        before.anchors[limb],
        states[index + 1]!.anchors[limb],
        EQUINE_STANCE_MOVES_LIFT,
      );
    },
  );
  const piece: number = 1 / steps;
  const events: IEquineStanceRowsEvent[] = [];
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
        time: timeOf((s + EQUINE_STANCE_MOVES_LOAD) * piece),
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
      (_: unknown, s: number): number => (s + (1 + EQUINE_STANCE_MOVES_LOAD) / 2) * piece,
    ).concat([1, 2]),
    events,
    goal: (share: number): IEquineBodyPoseGoal => {
      if (share >= 1)
        return {
          trunk: settle(share - 1),
          limbs: placedEquineStanceSupport(end.anchors),
        };
      const s: number = Math.min(steps - 1, Math.floor(share / piece));
      const local: number = share / piece - s;
      const before: IEquineStanceRowsState = states[s]!;
      const limb: AutoMovieArchetypeQuadrupedBody.Limb =
        order[s % order.length]!;
      if (local <= EQUINE_STANCE_MOVES_LOAD)
        return {
          trunk: transfers[s]!(local / EQUINE_STANCE_MOVES_LOAD),
          limbs: placedEquineStanceSupport(before.anchors),
        };
      const swing: number = eased(
        (local - EQUINE_STANCE_MOVES_LOAD) / (1 - EQUINE_STANCE_MOVES_LOAD),
      );
      const anchor: IAutoMovieVector3 = arcs[s]!(swing);
      return {
        trunk: stepsOf[s]!(swing),
        limbs: {
          ...placedEquineStanceSupport(before.anchors),
          [limb]: { kind: "placed", anchor, fold: 0 },
        },
      };
    },
  };
}
