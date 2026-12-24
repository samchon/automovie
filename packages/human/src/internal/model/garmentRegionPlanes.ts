import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentStretchSet,
  IAutoMovieGarmentWearer,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The bounds of a part as signed values at the corners of one neutral face.
 *
 * For joint sums `a` of `n` joints and `b` of `m` joints, the way between the
 * two places is `D / nm` with `D = nb - ma`. A corner `p` lies beyond a share
 * `s` of it when `m (np - a) D - s D²` is not negative. On one grid of
 * integers this needs no division, so neighbouring faces agree exactly.
 *
 * @returns Nothing where a joint is missing or two places coincide.
 */
export function garmentRegionPlanes(
  joints: IAutoMovieGarmentWearer["joints"],
  skin: readonly number[],
  part: IAutoMovieGarmentStretchSet.IPart,
): Point[] | null {
  if (!part.bounds.length) return null;
  const planes: Point[] = [];
  for (const { type, from, to, share } of part.bounds) {
    const places: (IAutoMovieVector3 | undefined)[] = [...from, ...to].map(
      (name) => joints[name],
    );
    if (!from.length || !to.length || places.includes(undefined)) return null;
    const grid: bigint[] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid(
      [...skin, ...places.flatMap((p): number[] => [p!.x, p!.y, p!.z]), share, 1],
    );
    const n: bigint = BigInt(from.length);
    const m: bigint = BigInt(to.length);
    const unit: bigint = grid[grid.length - 1]!;
    const wanted: bigint = grid[grid.length - 2]!;
    const start: bigint[] = [0n, 0n, 0n];
    const end: bigint[] = [0n, 0n, 0n];
    for (let i: number = 0; i < places.length; ++i)
      for (let axis: number = 0; axis < 3; ++axis)
        (i < from.length ? start : end)[axis]! += grid[9 + 3 * i + axis]!;
    const way: bigint[] = start.map((a, axis) => n * end[axis]! - m * a);
    const square: bigint = way.reduce((sum, d) => sum + d * d, 0n);
    if (!square) return null;
    const sign: bigint = type === "beyond" ? 1n : -1n;
    function corner(i: number): bigint {
      let along: bigint = 0n;
      for (let axis: number = 0; axis < 3; ++axis)
        along += (n * grid[i + axis]! - start[axis]!) * way[axis]!;
      return sign * (m * along * unit - wanted * square);
    }
    planes.push([corner(0), corner(3), corner(6)]);
  }
  return planes;
}

type Point = readonly [bigint, bigint, bigint];
