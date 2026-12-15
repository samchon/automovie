import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeEquineExpressionCue } from "../../animals/equine/AutoMovieArchetypeEquineExpressionCue";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/equine/AutoMovieArchetypeEquineStanceCue";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { EQUINE_STANCE_LIFT } from "./EQUINE_STANCE_LIFT";
import { EQUINE_STANCE_LOAD } from "./EQUINE_STANCE_LOAD";
import type { IEquineStanceRowsEvent } from "./IEquineStanceRowsEvent";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { alongEquineStanceSupport } from "./alongEquineStanceSupport";
import { movedEquineStanceSupport } from "./movedEquineStanceSupport";
import { placedEquineStanceSupport } from "./placedEquineStanceSupport";
import { prepareArcEquineStanceSupport } from "./prepareArcEquineStanceSupport";
import { prepareBlendEquineStanceSupport } from "./prepareBlendEquineStanceSupport";
import { transferEquineStanceSupport } from "./transferEquineStanceSupport";

/**
 * A step aside: each hoof in turn, the weight moved off it first, then swung
 * on a lifted path; the exit settles over the new anchors.
 * @param body The prepared solver.
 * @param start The state it starts from.
 * @param cue The step aside.
 * @returns Its plan, ending over the moved anchors.
 */
export function stepAsideEquineStanceRows<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineStanceCue.IStepAside,
): IEquineStanceRowsPlan {
  const sign: number = cue.side === "left" ? 1 : -1;
  const offset: IAutoMovieVector3 = alongEquineStanceSupport(start.trunk, {
    x: sign * cue.width,
    y: 0,
    z: 0,
  });
  const near: AutoMovieArchetypeEquineExpressionCue.Side = cue.side;
  const far: AutoMovieArchetypeEquineExpressionCue.Side =
    cue.side === "left" ? "right" : "left";
  const order: readonly AutoMovieArchetypeQuadrupedBody.Limb[] = [
    `${near}Fore`,
    `${near}Hind`,
    `${far}Fore`,
    `${far}Hind`,
  ];
  const states: IEquineStanceRowsState[] = [start];
  const loads: AutoMovieArchetypeFrame.IMotion[] = [];
  let stepped: IEquineStanceRowsState = start;
  for (const limb of order) {
    const loaded: AutoMovieArchetypeFrame.IMotion = movedEquineStanceSupport(
      stepped.trunk,
      transferEquineStanceSupport(body, stepped, limb),
    );
    loads.push(loaded);
    stepped = {
      trunk: loaded,
      anchors: {
        ...stepped.anchors,
        [limb]: AutoMovieCoreVector3.add(stepped.anchors[limb], offset),
      },
    };
    states.push(stepped);
  }
  const end: IEquineStanceRowsState = {
    trunk: movedEquineStanceSupport(start.trunk, offset),
    anchors: stepped.anchors,
  };
  const quarter: number = 1 / order.length;
  const transfers: readonly ReturnType<
    typeof prepareBlendEquineStanceSupport
  >[] = loads.map(
    (
      motion: AutoMovieArchetypeFrame.IMotion,
      index: number,
    ): ReturnType<typeof prepareBlendEquineStanceSupport> =>
      prepareBlendEquineStanceSupport(states[index]!.trunk, motion),
  );
  const settle: ReturnType<typeof prepareBlendEquineStanceSupport> =
    prepareBlendEquineStanceSupport(stepped.trunk, end.trunk);
  const arcs: readonly ((share: number) => IAutoMovieVector3)[] = order.map(
    (
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
      index: number,
    ): ((share: number) => IAutoMovieVector3) =>
      prepareArcEquineStanceSupport(
        states[index]!.anchors[limb],
        states[index + 1]!.anchors[limb],
        EQUINE_STANCE_LIFT,
      ),
  );
  const timeOf: (travel: number) => number =
    AutoMovieCoreMotionSampling.prepareMinimumJerkTime();
  const { share: eased }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const events: IEquineStanceRowsEvent[] = order.flatMap(
    (
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
      k: number,
    ): IEquineStanceRowsEvent[] => [
      {
        label: `${limb}Off`,
        entry: true,
        time: timeOf((k + EQUINE_STANCE_LOAD) * quarter),
      },
      {
        label: `${limb}On`,
        entry: true,
        time: timeOf((k + 1) * quarter),
      },
    ],
  );
  return {
    cue,
    start,
    end,
    keys: order
      .flatMap(
        (_: AutoMovieArchetypeQuadrupedBody.Limb, k: number): number[] => [
          (k + EQUINE_STANCE_LOAD) * quarter,
          (k + (1 + EQUINE_STANCE_LOAD) / 2) * quarter,
        ],
      )
      .concat([1, 2]),
    events,
    goal: (share: number): IEquineBodyPoseGoal => {
      if (share >= 1)
        return {
          trunk: settle(share - 1),
          limbs: placedEquineStanceSupport(end.anchors),
        };
      const k: number = Math.min(
        order.length - 1,
        Math.floor(share / quarter),
      );
      const local: number = share / quarter - k;
      const before: IEquineStanceRowsState = states[k]!;
      const limb: AutoMovieArchetypeQuadrupedBody.Limb = order[k]!;
      if (local <= EQUINE_STANCE_LOAD)
        return {
          trunk: transfers[k]!(local / EQUINE_STANCE_LOAD),
          limbs: placedEquineStanceSupport(before.anchors),
        };
      const swing: number = eased(
        (local - EQUINE_STANCE_LOAD) / (1 - EQUINE_STANCE_LOAD),
      );
      const anchor: IAutoMovieVector3 = arcs[k]!(swing);
      return {
        trunk: loads[k]!,
        limbs: {
          ...placedEquineStanceSupport(before.anchors),
          [limb]: { kind: "placed", anchor, fold: 0 },
        },
      };
    },
  };
}
