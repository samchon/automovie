import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { hypotBinary64, powBinary64 } from "../binary64/binary64Operations";
import { factorCholeskyBlock } from "../dense-linear-algebra/factorCholeskyBlock";
import { preparePivotGate } from "../dense-linear-algebra/preparePivotGate";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { IScatteredField } from "./IScatteredField";
import { scatteredBlocks } from "./scatteredBlocks";

/**
 * Prepare the smooth fields that take scattered places by stated shifts and leave everything beyond
 * one reach where it is.
 *
 * A field is a sum of one kernel at each place, `(1 - d)^5 (5 d + 1)` within the reach and zero beyond
 * it, with `d` as the share of the reach. It is twice continuously differentiable. The strengths at the
 * places follow from one symmetric positive definite system for each set of shifts.
 *
 * @reference H. Wendland, "Piecewise polynomial, positive definite and compactly supported radial
 *   functions of minimal degree", Adv. Comput. Math. 4, 1995, 389-396, doi:10.1007/BF02123482
 * @returns The prepared set. It fails for a reach that is not positive, and for places that do not all have the same one to five coordinates.
 */
export function prepareScatteredField({
  places,
  reach,
}: IScatteredField.IProps): IAutoMovieResult<
  IScatteredField,
  IAutoMovieGeometryError,
  null
> {
  if (reach <= 0)
    return refuseGeometry("construction", "A scattered field needs a positive reach", {
      path: "$input.reach",
      value: reach,
    });
  const odd: number = places.findIndex(
    ({ length }: readonly number[]): boolean =>
      length < 1 || length > DIMENSIONS || length !== places[0]!.length,
  );
  if (odd >= 0)
    return refuseGeometry(
      "construction",
      `A scattered field needs places of one to ${DIMENSIONS} coordinates, as many in each`,
      { path: `$input.places[${odd}]`, value: places[odd] },
    );

  /** Share of its strength that a place has at a point. */
  function share(point: readonly number[], place: readonly number[]): number {
    return kernel(measure(point, place) / reach);
  }

  const points = places.map((place) => [...place]);
  type Solver = (right: readonly number[]) => number[];
  let last: { indices: number[]; solver: Solver } | undefined;

  function factor(named: readonly (readonly number[])[]): Solver | null {
    const stands = preparePivotGate(named.length);
    const blocks: { start: number; end: number; apply: Solver }[] = [];
    let start = 0;
    for (const end of scatteredBlocks(named, reach)) {
      const rows: number[][] = [];
      for (let i = start; i < end; ++i) {
        const row: number[] = [];
        for (let j = start; j < i; ++j) row.push(share(named[i]!, named[j]!));
        row.push(1);
        rows.push(row);
      }
      const apply = factorCholeskyBlock(stands, rows);
      if (!apply) return null;
      if (start === 0 && end === named.length) return apply;
      blocks.push({ start, end, apply });
      start = end;
    }
    return (right) => {
      const solution: number[] = [];
      for (const block of blocks)
        for (const value of block.apply(right.slice(block.start, block.end)))
          solution.push(value);
      return solution;
    };
  }

  function solve(
    indices: readonly number[],
    shifts: readonly AutoMovieVector3Tuple[],
  ): IAutoMovieResult<IScatteredField.ISolved, IAutoMovieGeometryError, null> {
    const named: (readonly number[])[] = indices.map(
      (index: number): readonly number[] => points[index]!,
    );
    const solver: Solver | null = last && last.indices.length === indices.length
      && indices.every((index, i) => index === last!.indices[i])
      ? last.solver : factor(named);
    if (solver === null)
      return refuseGeometry(
        "construction",
        "The places of a scattered field lie too close together for their shifts to be told apart",
        { path: "$input.indices", value: indices },
      );
    if (last?.solver !== solver) last = { indices: [...indices], solver };
    const strengths: readonly number[][] = [0, 1, 2].map(
      (axis: number): number[] =>
        solver(
          shifts.map((shift: AutoMovieVector3Tuple): number => shift[axis]!),
        ),
    );
    const dimensions: number = named[0]?.length ?? 0;
    if (dimensions === 3 || dimensions === 4) {
      // Keep a site's coordinates and three strengths together in solve order.
      const stride: number = dimensions + 3;
      const sites: Float64Array = new Float64Array(stride * named.length);
      for (let i: number = 0; i < named.length; ++i) {
        const base: number = stride * i;
        sites.set(named[i]!, base);
        sites[base + dimensions] = strengths[0]![i]!;
        sites[base + dimensions + 1] = strengths[1]![i]!;
        sites[base + dimensions + 2] = strengths[2]![i]!;
      }
      return {
        success: true,
        value: {
          at: (point: readonly number[]): AutoMovieVector3Tuple =>
            sumSites(sites, dimensions, reach, point),
        },
      };
    }
    return {
      success: true,
      value: {
        at: (point: readonly number[]): AutoMovieVector3Tuple => {
          const shift: AutoMovieVector3Tuple = [0, 0, 0];
          for (let i: number = 0; i < named.length; ++i) {
            const own: number = share(point, named[i]!);
            for (let k: number = 0; k < 3; ++k)
              shift[k]! += own * strengths[k]![i]!;
          }
          return shift;
        },
      },
    };
  }

  return { success: true, value: { solve } };
}

/** Sum the sites in the same order and with the same kernel as the system. */
function sumSites(
  sites: Float64Array,
  dimensions: 3 | 4,
  reach: number,
  point: readonly number[],
): AutoMovieVector3Tuple {
  const x: number = point[0]!;
  const y: number = point[1]!;
  const z: number = point[2]!;
  const w: number = dimensions === 4 ? point[3]! : 0;
  let ax: number = 0;
  let ay: number = 0;
  let az: number = 0;
  for (let o: number = 0; o < sites.length; o += dimensions + 3) {
    const distance: number = hypotBinary64(
      x - sites[o]!,
      y - sites[o + 1]!,
      z - sites[o + 2]!,
      dimensions === 4 ? w - sites[o + 3]! : 0,
    );
    const own: number = kernel(distance / reach);
    const base: number = o + dimensions;
    ax += own * sites[base]!;
    ay += own * sites[base + 1]!;
    az += own * sites[base + 2]!;
  }
  return [ax, ay, az];
}

/** Share of a site's strength at a distance in units of the reach. */
function kernel(d: number): number {
  return d >= 1 ? 0 : powBinary64(1 - d, 5) * (5 * d + 1);
}

/** Dimensions up to which the kernel is positive definite. */
const DIMENSIONS: number = 5;

/** Distance between two points of the same one to five coordinates. */
function measure(point: readonly number[], place: readonly number[]): number {
  const off = (axis: number): number =>
    axis < place.length ? point[axis]! - place[axis]! : 0;
  const four: number = hypotBinary64(off(0), off(1), off(2), off(3));
  return place.length > 4 ? hypotBinary64(four, off(4)) : four;
}
