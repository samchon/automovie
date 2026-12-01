import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { squareHumanFrameVector } from "./squareHumanFrameVector";

/*
 * The direction a palm's fingers lie behind the head: toward the midline
 * (-X for the left hand, +X for the right, X the head link's +X made square
 * to the skin's normal) and up the head (its link's +Y made square to the
 * normal) by the nape's share.
 * Parameter head: The head link's rotation.
 * Parameter normal: The skin's outward normal there.
 * Parameter side: The hand's side.
 * Returns: The unit direction.
 */
export function fingersHumanBehindHead(
  head: IAutoMovieQuaternion,
  normal: IAutoMovieVector3,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 {
  // How far up a palm behind the head points its fingers, against one unit
  // across toward the midline (provisional), as the rest law laid them before
  // its migration (`restGoals.ts` at 17f76734a^).
  const nape: number = 0.6;
  // Up the head first, then across it square to the skin and to up, so the
  // turn toward the midline never tips the fingers down.
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    squareHumanFrameVector(
      AutoMovieEngineQuaternion.rotateVector(head, { x: 0, y: 1, z: 0 }),
      normal,
    ),
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    squareHumanFrameVector(
      squareHumanFrameVector(
        AutoMovieEngineQuaternion.rotateVector(head, { x: 1, y: 0, z: 0 }),
        normal,
      ),
      up,
    ),
  );
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.scale(across, side === "left" ? -1 : 1),
      up,
      nape,
    ),
  );
}
