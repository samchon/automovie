import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/AutoMovieArchetypeEquineComfortCue";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import { foldedEquineStanceSupport } from "./foldedEquineStanceSupport";
import { movedEquineStanceSupport } from "./movedEquineStanceSupport";
import { placedEquineStanceSupport } from "./placedEquineStanceSupport";
import { prepareBlendEquineStanceSupport } from "./prepareBlendEquineStanceSupport";
import { transferEquineStanceSupport } from "./transferEquineStanceSupport";

import { EQUINE_HOOF_ROWS_LOAD } from "./EQUINE_HOOF_ROWS_LOAD";

/**
 * A cow-kick of one hind hoof at an insect.
 * Parameter body: The prepared solver.
 * Parameter start: The state it starts from.
 * Parameter cue: The cow-kick.
 * Returns: Its plan, returning to the start.
 */
export function cowKickEquineHoofRows<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineComfortCue.ICowKick,
): IEquineStanceRowsPlan {
  const limb: AutoMovieArchetypeQuadrupedBody.Limb = `${cue.side}Hind`;
  const loaded: AutoMovieArchetypeFrame.IMotion = movedEquineStanceSupport(
    start.trunk,
    transferEquineStanceSupport(body, start, limb),
  );
  const chain: readonly IAutoMovieVector3[] = body.chain(limb, loaded, {
    kind: "placed",
    anchor: start.anchors[limb],
    fold: 0,
  });
  const load: ReturnType<typeof prepareBlendEquineStanceSupport> =
    prepareBlendEquineStanceSupport(start.trunk, loaded);
  const time: number =
    AutoMovieEngineMotionSampling.prepareMinimumJerkTime()(EQUINE_HOOF_ROWS_LOAD);
  return {
    cue,
    start,
    end: start,
    keys: [EQUINE_HOOF_ROWS_LOAD, 1],
    events: [
      { label: `${limb}Off`, entry: true, time },
      { label: `${limb}On`, entry: false, time },
    ],
    goal: (share: number): IEquineBodyPoseGoal =>
      share <= EQUINE_HOOF_ROWS_LOAD
        ? {
            trunk: load(share / EQUINE_HOOF_ROWS_LOAD),
            limbs: placedEquineStanceSupport(start.anchors),
          }
        : {
            trunk: loaded,
            limbs: {
              ...placedEquineStanceSupport(start.anchors),
              [limb]: foldedEquineStanceSupport(
                chain,
                COW_KICK,
                (share - EQUINE_HOOF_ROWS_LOAD) / (1 - EQUINE_HOOF_ROWS_LOAD),
              ),
            },
          },
  };
}

/**
 * A cow-kick's joint turns, degrees, hip first, negative swinging the hoof
 * forward: an authored pose.
 */
const COW_KICK: readonly [number, number, number, number] = [-45, 30, -60, 30];
