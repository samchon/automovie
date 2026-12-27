import { squareOf } from "../scalar-arithmetic/squareOf";
import * as AutoMovieGeometryBinary64Operations from "../../operations/AutoMovieGeometryBinary64Operations";
import {
  decomposeFiniteBinary64,
  hypotBinary64,
} from "../binary64/binary64Operations";
import { MAXIMUM_ASPECT_EDGE } from "./MAXIMUM_ASPECT_EDGE";
import { MINIMUM_ASPECT_EDGE } from "./MINIMUM_ASPECT_EDGE";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/*
 * A triangle's aspect: its longest edge squared divided by twice its area,
 * dimensionless.
 *
 * Twice the area is the length of the cross product of two edge vectors. With
 * `L` the longest edge and `h` the height standing on it, twice the area is `L
 * h`, so the aspect is `L / h`. Collinear corners give a zero cross product and
 * an infinite aspect.
 * Parameter positions: Flat xyz buffer.
 * Parameter a: First corner's vertex index.
 * Parameter b: Second corner's vertex index.
 * Parameter c: Third corner's vertex index.
 * Returns: The aspect, at least `2 / sqrt(3)`.
 */
export function aspectOf(
  positions: ArrayLike<number>,
  a: number,
  b: number,
  c: number,
): number {
  /*
   * Edge vector from `a` to `b`.
   */
  const ab: [number, number, number] = [
    positions[3 * b]! - positions[3 * a]!,
    positions[3 * b + 1]! - positions[3 * a + 1]!,
    positions[3 * b + 2]! - positions[3 * a + 2]!,
  ];

  /*
   * Edge vector from `a` to `c`.
   */
  const ac: [number, number, number] = [
    positions[3 * c]! - positions[3 * a]!,
    positions[3 * c + 1]! - positions[3 * a + 1]!,
    positions[3 * c + 2]! - positions[3 * a + 2]!,
  ];

  function edgeRange(): number {
    return Math.max(
      Math.abs(ab[0]),
      Math.abs(ab[1]),
      Math.abs(ab[2]),
      Math.abs(ac[0]),
      Math.abs(ac[1]),
      Math.abs(ac[2]),
    );
  }
  let range: number = edgeRange();
  // Detects overflow of this code's own edge range, not an invalid input, and
  // selects the rescaled measure.
  if (range === Infinity) {
    let maximum: number = 0;
    for (const vertex of [a, b, c])
      for (let axis: number = 0; axis < 3; ++axis)
        maximum = Math.max(maximum, Math.abs(positions[3 * vertex + axis]!));
    const divisor: number = powBinary64(
      2,
      Math.min(1023, floorLog2Positive(maximum)),
    );
    for (let axis: number = 0; axis < 3; ++axis) {
      const origin: number = positions[3 * a + axis]! / divisor;
      ab[axis] = positions[3 * b + axis]! / divisor - origin;
      ac[axis] = positions[3 * c + axis]! / divisor - origin;
    }
    range = edgeRange();
  }
  if (
    range > 0 &&
    (range < MINIMUM_ASPECT_EDGE || range > MAXIMUM_ASPECT_EDGE)
  ) {
    const divisor: number = powBinary64(
      2,
      Math.min(1023, floorLog2Positive(range)),
    );
    for (let axis: number = 0; axis < 3; ++axis) {
      ab[axis]! /= divisor;
      ac[axis]! /= divisor;
    }
  }

  /*
   * Squared length of the longest of the three edges, the third being `ac -
   * ab`.
   */
  const longest: number = Math.max(
    squareOf(ab[0]) + squareOf(ab[1]) + squareOf(ab[2]),
    squareOf(ac[0]) + squareOf(ac[1]) + squareOf(ac[2]),
    squareOf(ac[0] - ab[0]) + squareOf(ac[1] - ab[1]) + squareOf(ac[2] - ab[2]),
  );

  /*
   * Twice the area: the length of `ab x ac`.
   */
  const twiceArea: number = hypotBinary64(
    ab[1] * ac[2] - ab[2] * ac[1],
    ab[2] * ac[0] - ab[0] * ac[2],
    ab[0] * ac[1] - ab[1] * ac[0],
  );
  return twiceArea === 0 ? Infinity : longest / twiceArea;
}

function floorLog2Positive(value: number): number {
  const { significand, exponent } = decomposeFiniteBinary64(value);
  return exponent + significand.toString(2).length - 1;
}
