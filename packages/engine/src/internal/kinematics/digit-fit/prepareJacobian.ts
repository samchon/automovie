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
) => number[][] {
  return (
    f: (x: readonly number[]) => number[],
    x: readonly number[],
    analytic?: readonly (readonly number[] | undefined)[],
  ): number[][] => {
    function difference(i: number): number[] {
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
      const a: number[] = f(clipped ? projectedUp : up);
      const b: number[] = f(clipped ? projectedDown : down);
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
