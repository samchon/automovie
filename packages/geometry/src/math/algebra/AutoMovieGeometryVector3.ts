import type {
  AutoMovieVector3Tuple,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  addScaled as addScaledVector3,
  add as addVector3,
  boxCorners as boxCornersVector3,
  component as componentVector3,
  copy as copyVector3,
  create as createVector3,
  crossDifferenceInto as crossDifferenceIntoVector3,
  cross as crossVector3,
  distance as distanceVector3,
  dot as dotVector3,
  elevation as elevationVector3,
  equals as equalsVector3,
  fromHeading as fromHeadingVector3,
  heading as headingVector3,
  horizontalDistance as horizontalDistanceVector3,
  horizontal as horizontalVector3,
  length as lengthVector3,
  mean as meanVector3,
  normalizeTuple as normalizeTupleVector3,
  normalize as normalizeVector3,
  prepareLerp as prepareLerpVector3,
  scale as scaleVector3,
  subtract as subtractVector3,
  toTuple as toTupleVector3,
} from "../../internal/vectors/vector3";
import { angleBetween as angleBetweenVector3 } from "../../internal/vectors/vector3/angleBetween";

/**
 * Pure vector math over {@link IAutoMovieVector3} records and Cartesian tuples.
 *
 * Operations return fresh values unless their name explicitly ends in Into;
 * those write only the supplied target after reading every source component.
 * The engine keeps this small math layer independent of the renderer so it runs
 * headless without depending on `three.js`.
 */
export namespace AutoMovieGeometryVector3 {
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

  /**
   * Copy a vector's components into a fresh record, so a later edit of the
   * source leaves the copy unchanged.
   *
   * @param a The vector.
   * @returns The copy, without the source's further members.
   */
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

  /**
   * Read one component by its axis index.
   *
   * @param a The vector.
   * @param axis 0 for X, 1 for Y; any other index reads Z.
   * @returns The component.
   */
  export function component(a: IAutoMovieVector3, axis: number): number {
    return componentVector3(a, axis);
  }

  /**
   * Whether two vectors hold the same components, compared exactly; use
   * {@link distance} for a tolerance.
   *
   * @param a The first vector.
   * @param b The second vector.
   * @returns Whether every component equals its counterpart.
   */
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

  /**
   * Measure the distance between two positions in plan, ignoring their
   * heights.
   *
   * @param a The first position, Y up.
   * @param b The second position, in the same frame and unit.
   * @returns The distance in the XZ plane.
   */
  export function horizontalDistance(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): number {
    return horizontalDistanceVector3(a, b);
  }

  /**
   * Measure a direction's heading over the ground: its turn about +Y from +Z,
   * right-handed, so +X is 90.
   *
   * Port of three.js `Spherical.setFromCartesianCoords`'s theta, in degrees
   * (MIT, `src/math/Spherical.js`).
   *
   * @param a The direction, Y up; its height and length change nothing.
   * @returns Degrees in (-180, 180]; 0 for a vertical direction.
   */
  export function heading(a: IAutoMovieVector3): number {
    return headingVector3(a);
  }

  /**
   * Measure a direction's elevation above the ground plane.
   *
   * Complement of three.js `Spherical.setFromCartesianCoords`'s phi, in
   * degrees (MIT, `src/math/Spherical.js`).
   *
   * @param a The direction, Y up; its length changes nothing.
   * @returns Degrees in [-90, 90], positive upward; 0 for a zero vector.
   */
  export function elevation(a: IAutoMovieVector3): number {
    return elevationVector3(a);
  }

  /**
   * Make the level unit direction of a heading, the inverse of `heading`.
   *
   * Port of three.js `Vector3.setFromCylindricalCoords` at radius 1 and
   * height 0, in degrees (MIT, `src/math/Vector3.js`).
   *
   * @param heading Degrees about +Y from +Z.
   * @returns `(sin heading, 0, cos heading)`.
   */
  export function fromHeading(heading: number): IAutoMovieVector3 {
    return fromHeadingVector3(heading);
  }

  /**
   * List the eight corners of an axis-aligned box, X outermost and Z
   * innermost.
   *
   * @param min The box's least corner.
   * @param max The box's greatest corner.
   * @returns The corners, from `min` to `max`.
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
   * Return a fresh point formed by adding a scaled direction to a base point.
   *
   * Use compatible frames and offset units. Products are evaluated before the
   * coordinate sums, with the same binary64 behavior as separately scaling the
   * direction and adding it.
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
   * Write the right-handed cross product of two edges sharing an origin into a
   * caller-owned vector.
   *
   * Read both endpoint differences before writing. The target can alias the
   * origin or either endpoint. Edge order determines orientation, and all
   * operands share a coordinate frame.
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
   * Measure the Euclidean length of a Cartesian vector in its coordinate unit.
   *
   * Ordinary magnitudes use the square root of the dot product with itself.
   * Extreme finite values use a scaled norm to preserve a representable length.
   * The mathematical length itself can exceed the finite numeric range.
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
   * Measure Euclidean distance between two positions in the same frame and
   * unit.
   *
   * Use the same component subtraction and norm as measuring their
   * displacement. Large component differences or a true length outside the
   * finite range can produce a nonfinite result.
   */
  export function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
    return distanceVector3(a, b);
  }

  /**
   * Return a unit vector in the same direction, or a fresh zero vector for a
   * zero input.
   *
   * For an extreme finite magnitude, divide coordinates by the largest absolute
   * component before measuring the norm. This retains direction when the
   * original norm is subnormal or too large to represent. Callers admit
   * coordinates where their model requires them.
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
   * Snapshot a vector segment and return a function that evaluates its affine
   * line.
   *
   * Use one Cartesian frame and unit for both endpoints. The evaluator retains
   * the initial origin and coordinate differences. Later edits to the endpoint
   * records are invisible. Each call adds the origin to the endpoint difference
   * multiplied by the ratio, returns a fresh vector and allows extrapolation.
   * Ordinary binary64 operations apply, including overflow in the difference.
   */
  export function prepareLerp(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ): (ratio: number) => IAutoMovieVector3 {
    return prepareLerpVector3(from, to);
  }
}
