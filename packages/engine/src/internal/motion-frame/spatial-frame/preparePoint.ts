import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";

/**
 * A reader of a local point placed by a transform: scaled, rotated, then
 * translated, as IAutoMovieTransform composes. A caller may reuse its output
 * record when it only needs the coordinates for the duration of the read.
 */
export function preparePoint(
  frame: IAutoMovieTransform,
  out?: IAutoMovieVector3,
): (local: IAutoMovieVector3) => IAutoMovieVector3 {
  return (local: IAutoMovieVector3): IAutoMovieVector3 => {
    const placed: IAutoMovieVector3 = out ?? { x: 0, y: 0, z: 0 };
    placed.x = local.x * frame.scale.x;
    placed.y = local.y * frame.scale.y;
    placed.z = local.z * frame.scale.z;
    AutoMovieEngineQuaternion.rotateVectorInto(
      frame.rotation,
      placed,
      placed,
    );
    placed.x += frame.translation.x;
    placed.y += frame.translation.y;
    placed.z += frame.translation.z;
    return placed;
  };
}
