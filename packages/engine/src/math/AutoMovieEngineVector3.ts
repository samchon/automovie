import type {
  AutoMovieVector3Tuple,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  create as createVector3,
  copy as copyVector3,
  toTuple as toTupleVector3,
  component as componentVector3,
  equals as equalsVector3,
  mean as meanVector3,
  horizontal as horizontalVector3,
  horizontalDistance as horizontalDistanceVector3,
  heading as headingVector3,
  elevation as elevationVector3,
  fromHeading as fromHeadingVector3,
  boxCorners as boxCornersVector3,
  add as addVector3,
  subtract as subtractVector3,
  scale as scaleVector3,
  addScaled as addScaledVector3,
  dot as dotVector3,
  cross as crossVector3,
  crossDifferenceInto as crossDifferenceIntoVector3,
  length as lengthVector3,
  distance as distanceVector3,
  normalize as normalizeVector3,
  normalizeTuple as normalizeTupleVector3,
  prepareLerp as prepareLerpVector3,
} from "../internal/vectors/vector3";
import { angleBetween as angleBetweenVector3 } from "../internal/vectors/vector3/angleBetween";

/**
 * Pure vector math over {@link IAutoMovieVector3} records and Cartesian tuples.
 *
 * Operations return fresh values unless their name explicitly ends in Into;
 * those write only the supplied target after reading every source component.
 * The engine keeps this small math layer independent of the renderer so it runs
 * headless without depending on `three.js`.
 */
export namespace AutoMovieEngineVector3 {
  /**
   * Create a mutable Cartesian vector from its X, Y and Z components.
   *
   * Each omitted component defaults to zero. Supplied numbers are stored
   * directly, and the result is a fresh record.
   */
  export function create(
    x: number = 0,
    y?: number,
    z?: number,
  ): IAutoMovieVector3 {
    return createVector3(x, y, z);
  }

  /** Copy only the vector's three components into a fresh record. */
  export function copy(a: IAutoMovieVector3): IAutoMovieVector3 {
    return copyVector3(a);
  }

  /**
   * List a vector's components in X, Y, Z order.
   *
   * @param a The vector.
   * @returns A fresh tuple.
   */
  export function toTuple(a: IAutoMovieVector3): AutoMovieVector3Tuple {
    return toTupleVector3(a);
  }

  /** Read X at index 0, Y at index 1, and Z otherwise. */
  export function component(a: IAutoMovieVector3, axis: number): number {
    return componentVector3(a, axis);
  }

  /** Compare vector components exactly. */
  export function equals(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
    return equalsVector3(a, b);
  }

  /**
   * Average points with equal weights.
   *
   * @param points At least one point, in one frame and unit.
   * @returns Their centroid.
   */
  export function mean(
    points: readonly IAutoMovieVector3[],
  ): IAutoMovieVector3 {
    return meanVector3(points);
  }

  /**
   * Project a vector onto the ground plane, keeping X and Z.
   *
   * @param a The vector, Y up.
   * @returns The vector with a zero Y.
   */
  export function horizontal(a: IAutoMovieVector3): IAutoMovieVector3 {
    return horizontalVector3(a);
  }

  /** Measure distance in the XZ plane in the shared coordinate unit. */
  export function horizontalDistance(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): number {
    return horizontalDistanceVector3(a, b);
  }

  /**
   * Measure a right-handed heading in degrees around +Y from +Z.
   *
   * Return a value in `(-180, 180]` , or zero for a vertical direction.
   * Adapted from three.js `Spherical.setFromCartesianCoords` (MIT).
   */
  export function heading(a: IAutoMovieVector3): number {
    return headingVector3(a);
  }

  /**
   * Measure elevation in degrees above the XZ plane.
   *
   * Return a value in `[-90, 90]` , or zero for a zero vector. Complement of
   * the angle from three.js `Spherical.setFromCartesianCoords` (MIT).
   */
  export function elevation(a: IAutoMovieVector3): number {
    return elevationVector3(a);
  }

  /**
   * Read the level unit direction for degrees about +Y from +Z.
   *
   * Adapted from three.js `Vector3.setFromCylindricalCoords` (MIT).
   */
  export function fromHeading(heading: number): IAutoMovieVector3 {
    return fromHeadingVector3(heading);
  }

  /**
   * List all box corners from minimum to maximum, X outermost and Z innermost.
   */
  export function boxCorners(
    min: IAutoMovieVector3,
    max: IAutoMovieVector3,
  ): IAutoMovieVector3[] {
    return boxCornersVector3(min, max);
  }

  /**
   * Add two Cartesian vectors component by component.
   *
   * Use the same coordinate frame and units for both operands. The operation
   * returns a fresh vector with ordinary binary64 addition.
   */
  export function add(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return addVector3(a, b);
  }

  /**
   * Return the displacement from the second vector to the first.
   *
   * Subtract corresponding coordinates in the same frame and unit. The
   * operation returns a fresh vector.
   */
  export function subtract(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return subtractVector3(a, b);
  }

  /**
   * Multiply each Cartesian coordinate by the supplied scalar.
   *
   * The result is a fresh vector. Each multiplication follows ordinary binary64
   * rounding and overflow.
   */
  export function scale(a: IAutoMovieVector3, s: number): IAutoMovieVector3 {
    return scaleVector3(a, s);
  }

  /**
   * Return a fresh point offset by a direction times scale.
   *
   * Use compatible frames and units. Multiply before adding each component.
   */
  export function addScaled(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    s: number,
  ): IAutoMovieVector3 {
    return addScaledVector3(a, b, s);
  }

  /**
   * Return the dot product of two vectors in the same Cartesian frame.
   *
   * Multiply corresponding coordinates and add the three products. For unit
   * vectors the mathematical result is the cosine of their angle.
   */
  export function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
    return dotVector3(a, b);
  }

  /**
   * Return the right-handed cross product of two Cartesian vectors.
   *
   * The first cross the second establishes orientation, so X cross Y gives
   * positive Z. The result is a fresh vector.
   */
  export function cross(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return crossVector3(a, b);
  }

  /**
   * Write the right-handed cross product of two edges sharing an origin.
   *
   * The target may alias the origin or either endpoint. All operands use the
   * same frame.
   */
  export function crossDifferenceInto(
    target: IAutoMovieVector3,
    origin: IAutoMovieVector3,
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): void {
    crossDifferenceIntoVector3(target, origin, a, b);
  }

  /**
   * Measure Euclidean length in the coordinate unit.
   *
   * A scaled norm preserves representable extreme results. A true length
   * beyond the numeric range overflows.
   */
  export function length(a: IAutoMovieVector3): number {
    return lengthVector3(a);
  }

  /**
   * Measure the unsigned angle between two directions, in radians.
   *
   * The angle is `atan2(|a × b|, a · b)`, so it keeps full precision for
   * nearly parallel and nearly opposite directions, where the arc cosine of a
   * normalized dot product loses it. Neither direction needs unit length. The
   * result lies in `[0, π]`, and a zero vector on either side gives `0`.
   * Multiply by `180 / Math.PI` for degrees. Adapted from Godot
   * `Vector3::angle_to` (MIT).
   */
  export function angleBetween(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): number {
    return angleBetweenVector3(a, b);
  }

  /**
   * Measure Euclidean distance in the shared coordinate unit.
   *
   * Component differences or lengths beyond the numeric range can overflow.
   */
  export function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
    return distanceVector3(a, b);
  }

  /**
   * Return a unit direction or a fresh zero vector for zero input.
   *
   * Extreme finite components are rescaled to retain direction when the
   * original norm underflows or overflows.
   */
  export function normalize(a: IAutoMovieVector3): IAutoMovieVector3 {
    return normalizeVector3(a);
  }

  /**
   * Normalize a Cartesian tuple in X, Y, Z order.
   *
   * Return a fresh unit tuple or a fresh zero tuple for a zero input. The
   * vector normalizer supplies the same scaling for extreme finite components.
   */
  export function normalizeTuple(
    value: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple {
    return normalizeTupleVector3(value);
  }

  /**
   * Prepare affine reads from a snapshot of both endpoints.
   *
   * Return fresh vectors and permit extrapolation. Endpoint changes after
   * preparation have no effect.
   */
  export function prepareLerp(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ): (ratio: number) => IAutoMovieVector3 {
    return prepareLerpVector3(from, to);
  }
}
