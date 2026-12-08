import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read a sole socket's world height under a foot placement. */
export function readHumanFootSocketHeight(
  { ankle, rotation }: IAutoMovieMotionHumanFoot.IPlacement,
  point: IAutoMovieVector3,
): number {
  return ankle.y + AutoMovieEngineQuaternion.rotateVector(rotation, point).y;
}
