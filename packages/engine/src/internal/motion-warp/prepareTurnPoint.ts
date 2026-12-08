import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { UP } from "../vectors/vector3/UP";
import type { ITurnPoint } from "./ITurnPoint";

export function prepareTurnPoint(pivot: IAutoMovieVector3 | undefined): ITurnPoint {
  if (pivot === undefined)
    return (point: IAutoMovieVector3): IAutoMovieVector3 => point;
  const center: IAutoMovieVector3 = { ...pivot };
  const about: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(UP);
  return (point: IAutoMovieVector3, yaw: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      center,
      AutoMovieEngineQuaternion.rotateVector(
        about(yaw),
        AutoMovieEngineVector3.subtract(point, center),
      ),
    );
}
