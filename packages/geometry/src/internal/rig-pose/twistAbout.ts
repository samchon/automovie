import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { atan2Binary64 } from "../binary64/binary64Operations";

/**
 * The part of a turn about a unit direction that leaves a swing square to it, radians.
 *
 * @reference Dobrowolski 2015, "Swing-twist decomposition in Clifford algebra",
 *   arXiv:1506.05481.
 * @reference [three-vrm](https://github.com/pixiv/three-vrm): the same roll, as the
 *   turn less the shortest arc of its axis
 */
export function twistAbout(
  axis: IAutoMovieVector3,
  turn: IAutoMovieQuaternion,
): number {
  return 2 * atan2Binary64(AutoMovieGeometryVector3.dot(axis, turn), turn.w);
}
