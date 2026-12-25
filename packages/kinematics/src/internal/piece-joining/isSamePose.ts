import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import { directionsBetween } from "../frame-moving/directionsBetween";

/**
 * Whether two poses are one within the tolerances of the staging.
 *
 * Only places and values count. What moves differently through the same pose is still there.
 */
export function isSamePose(
  { bodies, staging: { tolerance } }: Pick<IAutoMovieResolvedStaging, "bodies" | "staging">,
  a: IAutoMovieResolvedPose,
  b: IAutoMovieResolvedPose,
): boolean {
  return a.bodies.every((one) => {
    const other: IAutoMovieResolvedPose.IBody | undefined = b.bodies.find((
      { body },
    ) => body === one.body);
    if (other === undefined) return false;
    const six: Float64Array = directionsBetween(one.root, other.root);
    return (
      AutoMovieGeometryVector3.length({ x: six[0]!, y: six[1]!, z: six[2]! }) <= tolerance.distance &&
      AutoMovieGeometryVector3.length({ x: six[3]!, y: six[4]!, z: six[5]! }) <= tolerance.angle &&
      one.values.every(
        (value, coordinate) =>
          Math.abs(value - other.values[coordinate]!) <=
          AutoMovieKinematicsCoordinateTolerance.read({ rig: bodies[one.body]!.rig, coordinate, tolerance }),
      )
    );
  });
}
