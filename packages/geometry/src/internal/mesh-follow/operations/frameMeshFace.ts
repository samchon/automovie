import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { roundMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import { cross } from "../../vectors/tuple3/cross";
import type { IMeshBind } from "../IMeshBind";

const MIN_NORM = powerOfTwo(-500);
const MAX_COMPONENT = powerOfTwo(511);

/**
 * Read the axes of one face of a skin: along its first edge, off the face and
 * across the edge.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the axes of a face, ported
 *
 * @returns Unit axes, or `null` for a face without an area.
 */
export function frameMeshFace(
  positions: ArrayLike<number>, [a, b, c]: Vector,
): readonly [Vector, Vector, Vector] | null {
  const to = (row: number): Vector => [
    positions[3 * row]! - positions[3 * a]!,
    positions[3 * row + 1]! - positions[3 * a + 1]!,
    positions[3 * row + 2]! - positions[3 * a + 2]!,
  ];
  const edge: Vector = to(b);
  const other = to(c);
  const size = Math.max(Math.abs(other[0]), Math.abs(other[1]), Math.abs(other[2]));
  // Bound each cross component by 2 * 2^1022 before subtracting products.
  if (Math.max(size, Math.abs(edge[0]), Math.abs(edge[1]), Math.abs(edge[2])) <= MAX_COMPONENT) {
    const off: Vector = cross(other, edge);
    const length = hypotBinary64(...edge);
    const area = hypotBinary64(...off);
    if (length >= MIN_NORM &&
        area > Math.max(MIN_NORM, 32 * Number.EPSILON * length * size)) {
      const along: Vector = [
        edge[0] / length,
        edge[1] / length,
        edge[2] / length,
      ];
      const out: Vector = [off[0] / area, off[1] / area, off[2] / area];
      return [along, out, cross(out, along)];
    }
  }
  // Recover both differences and their cross on one grid when either
  // norm saturates or cancellation could erase the triangle's area.
  const g = finiteBinary64Grid([a, b, c].flatMap((i) =>
    [positions[3 * i]!, positions[3 * i + 1]!, positions[3 * i + 2]!]));
  const u = [0, 1, 2].map((i) => g[i + 3]! - g[i]!);
  const v = [0, 1, 2].map((i) => g[i + 6]! - g[i]!);
  const normal = [0, 1, 2].map((i) => {
    const j = (i + 1) % 3, k = (i + 2) % 3;
    return v[j]! * u[k]! - v[k]! * u[j]!;
  });
  if (normal.every((value) => value === 0n)) return null;
  const along = unit(u);
  const out = unit(normal);
  return [along, out, cross(out, along)];
}

function unit(axis: readonly bigint[]): Vector {
  const denominator = axis.reduce((largest, value) => {
    const magnitude = value < 0n ? -value : value;
    return magnitude > largest ? magnitude : largest;
  }, 0n);
  const scaled = axis.map((numerator) => roundMotionKeyFraction({ numerator, denominator }));
  const norm = hypotBinary64(scaled[0]!, scaled[1]!, scaled[2]!);
  return [scaled[0]! / norm, scaled[1]! / norm, scaled[2]! / norm];
}

type Vector = IMeshBind.Vector;
