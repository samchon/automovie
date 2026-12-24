import type { IAutoMovieFitDigitDescent } from "@automovie/interface";

import type { IManifoldBlock } from "./IManifoldBlock";
import { differenceManifold } from "./differenceManifold";
import { retractManifold } from "./retractManifold";

/*
 * Prepare a Jacobian, probing feasible differences only for missing columns.
 * Uses either an explicit absolute half-width `step` or Ceres relative step
 * `relativeStepSize * max(1, |x_i|)` (`ceres-solver@70d6efc7c7`,
 * `include/ceres/numeric_diff_options.h:46`).
 * When `manifolds` is supplied, probes along tangent basis directions via
 * `retractManifold` / `differenceManifold` (`include/ceres/manifold.h:126-180`).
 */
export function prepareJacobian(
  n: number,
  project: IAutoMovieFitDigitDescent.IProps["project"],
  step?: number,
): (
  f: (x: readonly number[]) => number[],
  x: readonly number[],
  analytic?: readonly (readonly number[] | undefined)[],
  current?: readonly number[],
  coordinate?: IAutoMovieFitDigitDescent.IProps["projectCoordinate"],
  relativeStepSize?: number,
  manifolds?: readonly IManifoldBlock[],
) => number[][] {
  let sharedBusy: boolean = false;
  const sharedTrial: number[] = new Array<number>(n);
  const sharedUp: number[] = new Array<number>(n);
  const sharedDown: number[] = new Array<number>(n);
  const sharedTangentProbe: number[] = new Array<number>(n).fill(0);
  const sharedColumns: (readonly number[] | null)[] = new Array<
    readonly number[] | null
  >(n);
  return (
    f: (x: readonly number[]) => number[],
    x: readonly number[],
    analytic?: readonly (readonly number[] | undefined)[],
    current?: readonly number[],
    coordinate?: IAutoMovieFitDigitDescent.IProps["projectCoordinate"],
    relativeStepSize?: number,
    manifolds?: readonly IManifoldBlock[],
  ): number[][] => {
    const ownShared: boolean = !sharedBusy;
    if (ownShared) sharedBusy = true;
    const trial: number[] = ownShared ? sharedTrial : new Array<number>(n);
    const up: number[] = ownShared ? sharedUp : new Array<number>(n);
    const down: number[] = ownShared ? sharedDown : new Array<number>(n);
    if (manifolds === undefined) {
      for (let i: number = 0; i < n; ++i) {
        const value: number = x[i]!;
        trial[i] = value;
        up[i] = value;
        down[i] = value;
      }
    }
    const tangentProbe: number[] =
      manifolds !== undefined
        ? ownShared
          ? sharedTangentProbe.fill(0)
          : new Array<number>(n).fill(0)
        : [];
    const columns: (readonly number[] | null)[] = ownShared
      ? sharedColumns
      : new Array<readonly number[] | null>(n);
    let rows: number = current?.length ?? -1;

    try {
      function difference(i: number): number[] | null {
        if (manifolds !== undefined) {
          const halfWidth: number =
            relativeStepSize !== undefined
              ? relativeStepSize
              : step !== undefined
                ? step
                : DEFAULT_RELATIVE_STEP_SIZE;
          tangentProbe[i] = halfWidth;
          const projectedUp: readonly number[] = project(
            retractManifold(x, tangentProbe, manifolds),
          );
          tangentProbe[i] = -halfWidth;
          const projectedDown: readonly number[] = project(
            retractManifold(x, tangentProbe, manifolds),
          );
          tangentProbe[i] = 0;
          const span: number = differenceManifold(
            projectedUp,
            projectedDown,
            manifolds,
            n,
          )[i]!;
          if (span === 0) return null;
          const a: readonly number[] = f(projectedUp);
          const b: readonly number[] = f(projectedDown);
          const length: number = a.length;
          const column: number[] = new Array<number>(length);
          for (let k: number = 0; k < length; ++k)
            column[k] = (a[k]! - b[k]!) / span;
          return column;
        }
        const xi: number = x[i]!;
        const halfWidth: number =
          relativeStepSize !== undefined
            ? relativeStepSize * Math.max(1, Math.abs(xi))
            : step !== undefined
              ? step
              : DEFAULT_RELATIVE_STEP_SIZE * Math.max(1, Math.abs(xi));
        if (coordinate !== undefined && current !== undefined) {
          const higher: number = coordinate(i, xi + halfWidth);
          const lower: number = coordinate(i, xi - halfWidth);
          if (higher === lower) return null;
          let a: readonly number[];
          if (higher === xi) {
            a = current;
          } else {
            trial[i] = higher;
            a = f(trial);
            trial[i] = xi;
          }
          let b: readonly number[];
          if (lower === xi) {
            b = current;
          } else {
            trial[i] = lower;
            b = f(trial);
            trial[i] = xi;
          }
          const span: number =
            higher === xi + halfWidth && lower === xi - halfWidth
              ? 2 * halfWidth
              : higher - lower;
          const length: number = a.length;
          const column: number[] = new Array<number>(length);
          for (let k: number = 0; k < length; ++k)
            column[k] = (a[k]! - b[k]!) / span;
          return column;
        }
        up[i] = xi + halfWidth;
        down[i] = xi - halfWidth;
        const projectedUp: readonly number[] = project(up);
        const projectedDown: readonly number[] = project(down);

        // A separable bound can shorten just this coordinate's probe. Its
        // residual difference must use that actual feasible displacement;
        // dividing by 2*halfWidth would halve a derivative at either active end.
        let clipped: boolean =
          projectedUp.length === n &&
          projectedDown.length === n &&
          (!Object.is(projectedUp[i], up[i]) ||
            !Object.is(projectedDown[i], down[i]));
        if (clipped) {
          for (let index: number = 0; index < n; ++index) {
            if (index === i) continue;
            const value: number = x[index]!;
            if (
              !Object.is(projectedUp[index], value) ||
              !Object.is(projectedDown[index], value)
            ) {
              clipped = false;
              break;
            }
          }
        }
        const span: number = clipped
          ? projectedUp[i]! - projectedDown[i]!
          : 2 * halfWidth;
        // The separable check above proves the other coordinates are
        // unchanged. A pinned axis needs neither probe, a bound only one.
        if (clipped && span === 0) {
          up[i] = xi;
          down[i] = xi;
          return null;
        }
        const a: readonly number[] =
          clipped && current !== undefined && Object.is(projectedUp[i], xi)
            ? current
            : f(clipped ? projectedUp : up);
        const b: readonly number[] =
          clipped && current !== undefined && Object.is(projectedDown[i], xi)
            ? current
            : f(clipped ? projectedDown : down);
        up[i] = xi;
        down[i] = xi;
        const length: number = a.length;
        const column: number[] = new Array<number>(length);
        for (let k: number = 0; k < length; ++k)
          column[k] = (a[k]! - b[k]!) / span;
        return column;
      }

      for (let i: number = 0; i < n; ++i) {
        const col: readonly number[] | null = analytic?.[i] ?? difference(i);
        columns[i] = col;
        if (col !== null && rows < 0) rows = col.length;
      }
      if (rows < 0) rows = f(x).length;
      const out: number[][] = new Array<number[]>(rows);
      for (let k: number = 0; k < rows; ++k) {
        const row: number[] = new Array<number>(n);
        for (let i: number = 0; i < n; ++i) {
          const col: readonly number[] | null = columns[i]!;
          row[i] = col === null ? 0 : col[k]!;
        }
        out[k] = row;
      }
      return out;
    } finally {
      if (ownShared) {
        sharedColumns.fill(null);
        sharedBusy = false;
      }
    }
  };
}

/** Default Ceres relative finite-difference step size (`ceres-solver@70d6efc7c7`, `numeric_diff_options.h:46`). */
const DEFAULT_RELATIVE_STEP_SIZE: number = 1e-6;
