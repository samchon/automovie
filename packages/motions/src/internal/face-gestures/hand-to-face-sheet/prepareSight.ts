import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveHumanTrunk } from "../../trunk-pose/prepareResolveHumanTrunk";
import { SIGHT as HAND_TO_FACE_SHEET_DATA_SIGHT } from "../hand-to-face-sheet-data/SIGHT";
import type { ISight } from "./ISight";

/**
 * The bones a sheet's place reads on a posture, and the point between the eyes.
 *
 * @param context The body.
 * @param side The hand.
 * @returns For the posture so far, whose trunk carries the eyes and the
 * shoulder, the bones and the eyes' midpoint.
 */
export function prepareSight(
  context: Pick<IAutoMovieMotionHumanActionContext, "body">,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => ISight {
  const requested: (typeof HAND_TO_FACE_SHEET_DATA_SIGHT)[AutoMovieHumanSide] =
    HAND_TO_FACE_SHEET_DATA_SIGHT[side];
  const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(context.body, requested);
  return (posture: IAutoMovieMotionHumanPosture): ISight => {
    const bones: IAutoMovieResolvedBones = trunk(posture);
    const eyes: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        bones[AutoMovieEngineBoneIndex.leftEye]!.worldPosition,
        bones[AutoMovieEngineBoneIndex.rightEye]!.worldPosition,
      ),
      0.5,
    );
    return { bones, eyes };
  };
}
