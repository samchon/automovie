import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/AutoMovieArchetypeEquineComfortCue";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { EQUINE_STAMP } from "./EQUINE_STAMP";
import { EQUINE_STANCE_LOAD } from "./EQUINE_STANCE_LOAD";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { movedEquineStanceSupport } from "./movedEquineStanceSupport";
import { placedEquineStanceSupport } from "./placedEquineStanceSupport";
import { prepareBlendEquineStanceSupport } from "./prepareBlendEquineStanceSupport";
import { transferEquineStanceSupport } from "./transferEquineStanceSupport";

/**
 * A stamp of one hoof.
 * @param body The prepared solver.
 * @param start The state it starts from.
 * @param cue The stamp.
 * @returns Its plan, returning to the start.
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
    y: EQUINE_STAMP,
    z: 0,
  });
  const lifting: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(place, raised);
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
      { label: `${cue.limb}Off`, entry: true, time },
      { label: `${cue.limb}On`, entry: false, time },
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
              [cue.limb]: {
                kind: "placed",
                anchor: lifting(
                  (share - EQUINE_STANCE_LOAD) / (1 - EQUINE_STANCE_LOAD),
                ),
                fold: 0,
              },
            },
          },
  };
}
