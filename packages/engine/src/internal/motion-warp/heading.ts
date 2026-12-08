import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { FORWARD } from "./FORWARD";

/**
 * A rotation's heading: its +Z's direction about world +Y, degrees, 0 facing
 * +Z.
 */
export function heading(rotation: IAutoMovieQuaternion): number {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    FORWARD,
  );
  return (Math.atan2(forward.x, forward.z) * 180) / Math.PI;
}
