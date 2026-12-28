import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftSolid } from "../loft-solid/ILoftSolid";

/** Share of a corner below which the closest place lies on the edge across from it. Shares are rounded on the way. */
const NONE: number = 8 * Number.EPSILON;

/**
 * Tell whether a point lies outside of a loft, from its closest place alone.
 *
 * Within a triangle its own side tells it. On an edge or a corner the faces round it do,
 * each by its angle there, which is right on every closed skin that does not cross itself.
 * The smooth normal of a sharp rim leans to one of its sides and tells nothing.
 *
 * @reference [Baerentzen and Aanaes, 2005](https://doi.org/10.1109/TVCG.2005.49): the angle-weighted normal gives the sign
 * @param nearest Triangle of the closest place.
 * @param shares Shares of its corners there.
 * @param beside Triangles among which are all that touch it, asked for on an edge or a corner only. Minus one for none.
 * @param way From the closest place to the point.
 */
export function readLoftSide({ positions, triangles }: Pick<ILoftSolid, "positions" | "triangles">, { nearest, shares, beside, way }: {
  readonly nearest: number;
  readonly shares: readonly [number, number, number];
  readonly beside: () => readonly number[];
  readonly way: Readonly<Vector>;
}): boolean {
  // Fast path: interior of the nearest triangle needs no neighbor scan or temporary arrays.
  if (shares[0] > NONE && shares[1] > NONE && shares[2] > NONE) {
    if (nearest < 0) return true;
    const t: number = 3 * nearest;
    const o0: number = 3 * triangles[t]!;
    const o1: number = 3 * triangles[t + 1]!;
    const o2: number = 3 * triangles[t + 2]!;
    const x0: number = positions[o0]!;
    const y0: number = positions[o0 + 1]!;
    const z0: number = positions[o0 + 2]!;
    const ux: number = positions[o1]! - x0;
    const uy: number = positions[o1 + 1]! - y0;
    const uz: number = positions[o1 + 2]! - z0;
    const vx: number = positions[o2]! - x0;
    const vy: number = positions[o2 + 1]! - y0;
    const vz: number = positions[o2 + 2]! - z0;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    const size: number = hypotBinary64(nx, ny, nz);
    if (size === 0) return true;
    return (nx * way[0] + ny * way[1] + nz * way[2]) / size >= 0;
  }
  const corner = (face: number, i: number): Vector => {
    const at: number = 3 * triangles[3 * face + i % 3]!;
    return [positions[at]!, positions[at + 1]!, positions[at + 2]!];
  };
  const touched: readonly Vector[] = [0, 1, 2].filter((i) => shares[i]! > NONE).map(
    (i) => corner(nearest, i),
  );
  const faces: readonly number[] = touched.length === 3
    ? [nearest]
    : [nearest, ...beside()];
  let sum: number = 0;
  for (const face of new Set(faces)) {
    if (face < 0) continue;
    const corners: readonly Vector[] = [
      corner(face, 0),
      corner(face, 1),
      corner(face, 2),
    ];
    // Corners at one place can have several numbers, so their places are compared.
    const on: readonly number[] = touched.map((point) =>
      corners.findIndex((other) => other.every((v, a) => v === point[a])),
    );
    if (on.includes(-1)) continue;
    const i: number = on[0]!;
    const [u, v]: [Vector, Vector] = [
      minus(corners[(i + 1) % 3]!, corners[i]!),
      minus(corners[(i + 2) % 3]!, corners[i]!),
    ];
    const normal: Vector = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const size: number = hypotBinary64(...normal);
    if (size === 0) continue;
    const angle: number = touched.length > 1
      ? 1
      : acosBinary64(
          Math.max(
            -1,
            Math.min(1, inner(u, v) / Math.sqrt(inner(u, u) * inner(v, v))),
          ),
        );
    sum += angle * inner(normal, way) / size;
  }
  return sum >= 0;
}

type Vector = [number, number, number];

const minus = (
  [a, b, c]: Readonly<Vector>,
  [x, y, z]: Readonly<Vector>,
): Vector => [a - x, b - y, c - z];

const inner = (
  [a, b, c]: Readonly<Vector>,
  [x, y, z]: Readonly<Vector>,
): number => a * x +
  b * y +
  c * z;
