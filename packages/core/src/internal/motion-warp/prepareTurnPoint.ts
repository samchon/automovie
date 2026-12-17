import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { UP } from "../vectors/vector3/UP";
import type { ITurnPoint } from "./ITurnPoint";

export function prepareTurnPoint(
  pivot: IAutoMovieVector3 | undefined,
): ITurnPoint {
  if (pivot === undefined)
    return (point: IAutoMovieVector3): IAutoMovieVector3 => point;
  const center: IAutoMovieVector3 = { ...pivot };
  const about: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle(UP);
  return (point: IAutoMovieVector3, yaw: number): IAutoMovieVector3 =>
    AutoMovieCoreVector3.add(
      center,
      AutoMovieCoreQuaternion.rotateVector(
        about(yaw),
        AutoMovieCoreVector3.subtract(point, center),
      ),
    );
}
