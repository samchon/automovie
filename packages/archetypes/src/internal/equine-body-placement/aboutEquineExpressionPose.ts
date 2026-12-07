import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * A rigid turn of a frame about a pivot: the pivot stays put.
 * @param frame The frame to turn.
 * @param pivot The fixed point, in the frame's parent space.
 * @param rotation The turn.
 * @returns The turned frame.
 */
export function aboutEquineExpressionPose(
  frame: IAutoMovieTransform,
  pivot: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieTransform {
  return AutoMovieArchetypeFrame.move(
    {
      rotation,
      translation: AutoMovieEngineVector3.subtract(
        pivot,
        AutoMovieEngineQuaternion.rotateVector(rotation, pivot),
      ),
    },
    frame,
  );
}
