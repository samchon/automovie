import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { factorCholeskyBlock } from "../dense-linear-algebra/factorCholeskyBlock";
import { preparePivotGate } from "../dense-linear-algebra/preparePivotGate";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { NESTED_COORDINATE_OPERATIONS } from "../scalar-arithmetic/NESTED_COORDINATE_OPERATIONS";
import type { IScatteredField } from "./IScatteredField";
import { scatteredBlocks } from "./scatteredBlocks";
import { siteKernel } from "./siteKernel";
import { sumSites } from "./sumSites";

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
        for (let j = start; j < i; ++j)
          row.push(siteKernel(measure(named[i]!, named[j]!) / reach, true));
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
    let matrixRounding: boolean = false;
    const strengths: readonly number[][] = [0, 1, 2].map((axis: number): number[] => {
      const right: number[] = shifts.map((shift: AutoMovieVector3Tuple): number => shift[axis]!);
      const weights: number[] = solver(right);
      if (!matrixRounding && weights.length > 1) {
        // Bound amplification in this component before probing. Allow two
        // units of roundoff for the general power, one for its product and
        // one for the compensated kernel, with one spare for the bound.
        // Keep their combined effect within the pivot gate's rounding scale.
        let total: number = 0;
        let largest: number = 0;
        for (let i: number = 0; i < weights.length; ++i) {
          total += Math.abs(weights[i]!);
          largest = Math.max(largest, Math.abs(right[i]!));
        }
        // An overflowing sum cannot certify the change of rounding.
        matrixRounding = total === Infinity ||
          (largest > 0 && total / largest > (weights.length + NESTED_COORDINATE_OPERATIONS) / 5);
      }
      return weights;
    });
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
            sumSites(sites, dimensions, reach, point, matrixRounding),
        },
      };
    }
    return {
      success: true,
      value: {
        at: (point: readonly number[]): AutoMovieVector3Tuple => {
          const shift: AutoMovieVector3Tuple = [0, 0, 0];
          for (let i: number = 0; i < named.length; ++i) {
            const own: number = siteKernel(measure(point, named[i]!) / reach, matrixRounding);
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

/** Dimensions up to which the kernel is positive definite. */
const DIMENSIONS: number = 5;

/** Distance between two points of the same one to five coordinates. */
function measure(point: readonly number[], place: readonly number[]): number {
  const off = (axis: number): number =>
    axis < place.length ? point[axis]! - place[axis]! : 0;
  const four: number = hypotBinary64(off(0), off(1), off(2), off(3));
  return place.length > 4 ? hypotBinary64(four, off(4)) : four;
}
