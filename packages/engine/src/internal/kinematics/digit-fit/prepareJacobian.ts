import type { IAutoMovieFitDigitDescent } from "@automovie/interface";

/*
 * Prepare a Jacobian, probing feasible differences only for missing columns.
 */
export function prepareJacobian(
  n: number,
  project: IAutoMovieFitDigitDescent.IProps["project"],
  step: number,
): (
  f: (x: readonly number[]) => number[],
  x: readonly number[],
  analytic?: readonly (readonly number[] | undefined)[],
  current?: readonly number[],
  coordinate?: IAutoMovieFitDigitDescent.IProps["projectCoordinate"],
) => number[][] {
  return (
    f: (x: readonly number[]) => number[],
    x: readonly number[],
    analytic?: readonly (readonly number[] | undefined)[],
    current?: readonly number[],
    coordinate?: IAutoMovieFitDigitDescent.IProps["projectCoordinate"],
  ): number[][] => {
    function difference(i: number): number[] {
      if (coordinate !== undefined && current !== undefined) {
        const higher: number = coordinate(i, x[i]! + step);
        const lower: number = coordinate(i, x[i]! - step);
        if (higher === lower) return new Array<number>(current.length).fill(0);
        function probe(value: number): readonly number[] {
          if (value === x[i]) return current!;
          const trial: number[] = [...x];
          trial[i] = value;
          return f(trial);
        }
        const a: readonly number[] = probe(higher);
        const b: readonly number[] = probe(lower);
        const span: number = higher === x[i]! + step && lower === x[i]! - step
          ? 2 * step : higher - lower;
        return a.map((v: number, k: number): number => (v - b[k]!) / span);
      }
      const up: number[] = [...x];
      const down: number[] = [...x];
      up[i] = up[i]! + step;
      down[i] = down[i]! - step;
      const projectedUp: number[] = [...project(up)];
      const projectedDown: number[] = [...project(down)];

      // A separable bound can shorten just this coordinate's probe. Its
      // residual difference must use that actual feasible displacement;
      // dividing by 2*step would halve a derivative at either active end.
      const clipped: boolean =
        projectedUp.length === n &&
        projectedDown.length === n &&
        x.every(
          (value: number, index: number): boolean =>
            index === i ||
            (Object.is(projectedUp[index], value) &&
              Object.is(projectedDown[index], value)),
        ) &&
        (!Object.is(projectedUp[i], up[i]) ||
          !Object.is(projectedDown[i], down[i]));
      const span: number = clipped
        ? projectedUp[i]! - projectedDown[i]!
        : 2 * step;
      const divisor: number = span === 0 ? 2 * step : span;
      // The separable check above proves the other coordinates are
      // unchanged. A pinned axis needs neither probe, a bound only one.
      const a: readonly number[] =
        clipped && current !== undefined && Object.is(projectedUp[i], x[i])
          ? current : f(clipped ? projectedUp : up);
      const b: readonly number[] =
        clipped && current !== undefined && Object.is(projectedDown[i], x[i])
          ? current : f(clipped ? projectedDown : down);
      return a.map((v: number, k: number): number => (v - b[k]!) / divisor);
    }
    const columns: (readonly number[])[] = x.map(
      (_v: number, i: number): readonly number[] =>
        analytic?.[i] ?? difference(i),
    );
    return columns[0]!.map((_r: number, k: number): number[] =>
      columns.map((c: readonly number[]): number => c[k]!),
    );
  };
}
