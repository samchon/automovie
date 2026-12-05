import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IHumanArmSweepPlacement as Placement,
} from "./IHumanArmSweepPlacement";

/**
 * Differentiate the least signed hull distance along a penetrating arm chord.
 * For an interior minimizer between two active face planes, its longitudinal
 * stationarity determines their multipliers. The resulting covector is not
 * generally unit length. Unique or unresolved face readings keep the native
 * distance query's normal.
 * Parameter shape: The waypoint obstacle with its placed physical solid.
 * Returns: The reader of the world covector used for endpoint gradients, at the
 * native segment witness and signed distance, the relative endpoint
 * displacement in world metres and the nearest point's position along the
 * segment.
 */
export function prepareHumanArmSweepGradient(
  shape: Placement,
): (
  nearest: IAutoMoviePhysicalShapeNearest.IResult,
  span: IAutoMovieVector3,
  u: number,
) => IAutoMovieVector3 {
  const solid = shape.shape;
  if (solid.kind !== "hull")
    return (
      nearest: IAutoMoviePhysicalShapeNearest.IResult,
    ): IAutoMovieVector3 => nearest.normal;
  const { faces } = AutoMovieEnginePhysics.physicalShapeHull(solid);
  const centre = AutoMovieEngineVector3.add(
    shape.pose.position,
    AutoMovieEngineQuaternion.rotateVector(
      shape.pose.rotation,
      solid.transform.position,
    ),
  );
  const rotation = AutoMovieEngineQuaternion.multiply(
    shape.pose.rotation,
    solid.transform.rotation,
  );
  const inverse = AutoMovieEngineQuaternion.inverse(rotation);
  const off: number = AutoMovieEngineVector3.length(centre);
  return (
    nearest: IAutoMoviePhysicalShapeNearest.IResult,
    span: IAutoMovieVector3,
    u: number,
  ): IAutoMovieVector3 => {
    if (nearest.distance >= 0 || u <= 0 || u >= 1) return nearest.normal;
    const slopeError: number = ROUNDING * AutoMovieEngineVector3.length(span);
    if (
      Math.abs(AutoMovieEngineVector3.dot(nearest.normal, span)) <= slopeError
    )
      return nearest.normal;
    const point = AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(nearest.at, centre),
    );
    const direction = AutoMovieEngineQuaternion.rotateVector(inverse, span);
    const error: number =
      ROUNDING *
      (AutoMovieEngineVector3.length(nearest.at) +
        off +
        AutoMovieEngineVector3.length(point) +
        Math.abs(nearest.distance));
    let negative: IAutoMovieVector3 | undefined;
    let positive: IAutoMovieVector3 | undefined;
    let low: number = 0;
    let high: number = 0;
    for (const face of faces) {
      const distance: number =
        AutoMovieEngineVector3.dot(face.normal, point) - face.offset;
      if (Math.abs(distance - nearest.distance) > error) continue;
      const slope: number = AutoMovieEngineVector3.dot(face.normal, direction);
      if (slope < -slopeError && negative === undefined) {
        negative = face.normal;
        low = slope;
      } else if (slope > slopeError && positive === undefined) {
        positive = face.normal;
        high = slope;
      } else return nearest.normal;
    }
    if (negative === undefined || positive === undefined) return nearest.normal;
    return AutoMovieEngineQuaternion.rotateVector(
      rotation,
      AutoMovieEngineVector3.prepareLerp(negative, positive)(
        -low / (high - low),
      ),
    );
  };
}

/**
 * Forward rounding bound for the two rigid transforms, plane dot and
 * subtraction (fewer than 64 serial rounded operations).
 */
const ROUNDING: number = (64 * Number.EPSILON) / (1 - 64 * Number.EPSILON);
