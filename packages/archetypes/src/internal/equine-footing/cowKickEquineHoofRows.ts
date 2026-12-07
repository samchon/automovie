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

import { EQUINE_COW_KICK } from "./EQUINE_COW_KICK";
import { EQUINE_STANCE_LOAD } from "./EQUINE_STANCE_LOAD";

/**
 * A cow-kick of one hind hoof at an insect.
 * @param body The prepared solver.
 * @param start The state it starts from.
 * @param cue The cow-kick.
 * @returns Its plan, returning to the start.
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
    AutoMovieEngineMotionSampling.prepareMinimumJerkTime()(EQUINE_STANCE_LOAD);
  return {
    cue,
    start,
    end: start,
    keys: [EQUINE_STANCE_LOAD, 1],
    events: [
      { label: `${limb}Off`, entry: true, time },
      { label: `${limb}On`, entry: false, time },
    ],
    goal: (share: number): IEquineBodyPoseGoal =>
      share <= EQUINE_STANCE_LOAD
        ? {
            trunk: load(share / EQUINE_STANCE_LOAD),
            limbs: placedEquineStanceSupport(start.anchors),
          }
        : {
            trunk: loaded,
            limbs: {
              ...placedEquineStanceSupport(start.anchors),
              [limb]: foldedEquineStanceSupport(
                chain,
                EQUINE_COW_KICK,
                (share - EQUINE_STANCE_LOAD) / (1 - EQUINE_STANCE_LOAD),
              ),
            },
          },
  };
}
