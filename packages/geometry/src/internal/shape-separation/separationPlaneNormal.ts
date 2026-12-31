import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";

/**
 * Turn the boundary y = 0 of a half space by its solid and link quaternions, unrounded.
 *
 * A stored quaternion is not exactly of unit length, so it turns a normal and
 * the points of its plane by slightly different maps. Turn two tangents as
 * points of the plane and cross them. A point which takes the same turns then
 * stays on the plane.
 *
 * @param solid Solid quaternion in xyzw order.
 * @param placed Seven numbers a bone: the world place, then the quaternion.
 * @param at First number of the bone that carries the half space.
 * @returns The world normal out of the half space, of any length.
 */
export function separationPlaneNormal(
  solid: Float64Array,
  placed: Float64Array,
  at: number,
): [bigint, bigint, bigint] {
  const grid: bigint[] = finiteBinary64Grid([
    1, solid[0]!, solid[1]!, solid[2]!, solid[3]!,
    placed[at + 3]!, placed[at + 4]!, placed[at + 5]!, placed[at + 6]!,
  ]);
  const square: bigint = grid[0]! * grid[0]!;
  const x = turn(5, turn(1, [1n, 0n, 0n]));
  const z = turn(5, turn(1, [0n, 0n, 1n]));
  return [
    z[1] * x[2] - z[2] * x[1],
    z[2] * x[0] - z[0] * x[2],
    z[0] * x[1] - z[1] * x[0],
  ];

  function turn(q: number, [u, v, w]: [bigint, bigint, bigint]): [bigint, bigint, bigint] {
    const a = grid[q]!, b = grid[q + 1]!, c = grid[q + 2]!, d = grid[q + 3]!;
    const i = 2n * (b * w - c * v), j = 2n * (c * u - a * w), k = 2n * (a * v - b * u);
    return [
      u * square + d * i + b * k - c * j,
      v * square + d * j + c * i - a * k,
      w * square + d * k + a * j - b * i,
    ];
  }
}
