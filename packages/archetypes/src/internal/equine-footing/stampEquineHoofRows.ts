import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/AutoMovieArchetypeEquineComfortCue";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import { movedEquineStanceSupport } from "./movedEquineStanceSupport";
import { placedEquineStanceSupport } from "./placedEquineStanceSupport";
import { prepareBlendEquineStanceSupport } from "./prepareBlendEquineStanceSupport";
import { transferEquineStanceSupport } from "./transferEquineStanceSupport";

import { EQUINE_HOOF_ROWS_LOAD } from "./EQUINE_HOOF_ROWS_LOAD";

/**
 * A stamp of one hoof.
 * Parameter body: The prepared solver.
 * Parameter start: The state it starts from.
 * Parameter cue: The stamp.
 * Returns: Its plan, returning to the start.
 */
export function stampEquineHoofRows<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineComfortCue.IStamp,
): IEquineStanceRowsPlan {
  const loaded: AutoMovieArchetypeFrame.IMotion = movedEquineStanceSupport(
    start.trunk,
    transferEquineStanceSupport(body, start, cue.limb),
  );
  const place: IAutoMovieVector3 = start.anchors[cue.limb];
  const raised: IAutoMovieVector3 = AutoMovieEngineVector3.add(place, {
    x: 0,
    y: STAMP,
    z: 0,
  });
  const lifting: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(place, raised);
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
      { label: `${cue.limb}Off`, entry: true, time },
      { label: `${cue.limb}On`, entry: false, time },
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
              [cue.limb]: {
                kind: "placed",
                anchor: lifting((share - EQUINE_HOOF_ROWS_LOAD) / (1 - EQUINE_HOOF_ROWS_LOAD)),
                fold: 0,
              },
            },
          },
  };
}

/**
 * A stamp's lift, metres: authored.
 */
const STAMP: number = 0.12;
