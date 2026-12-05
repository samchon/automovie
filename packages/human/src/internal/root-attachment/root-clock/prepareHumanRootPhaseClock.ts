import { AutoMovieEngineMath, AutoMovieEngineSplineCurve } from "@automovie/engine";

import type { IHumanRootPhaseClock } from "./IHumanRootPhaseClock";
import { humanRootClockTurn } from "./humanRootClockTurn";

/**
 * Actual periodic cubic plus a linear winding; derivative extrema certify its
 * clock before inversion.
 */
export function prepareHumanRootPhaseClock(
  values: readonly (readonly [number, number])[],
  sense: 1 | -1,
  what: string,
): IHumanRootPhaseClock {
  const n: number = values.length;
  if (n < 4) throw new Error(what + " needs complete controls");
  for (let k: number = 1; k <= n; k++)
    if (
      sense *
          ((k === n ? values[0]![1] + sense * humanRootClockTurn : values[k]![1]) -
            values[k - 1]![1]) <= 0
    )
      throw new Error(what + " phase is not a single monotone graph");
  const coefficients: number[] = AutoMovieEngineSplineCurve.interpolate(
    values.map(
      (
        [value, angle]: readonly [number, number],
        k: number,
      ): [number, number] => [value, angle - (sense * humanRootClockTurn * k) / n],
    ),
  );
  function read(c: number): ReturnType<typeof AutoMovieEngineSplineCurve.jet> {
    return AutoMovieEngineSplineCurve.jet(coefficients, n, c);
  }
  for (let k: number = 0; k < n; k++) {
    const a: number = (humanRootClockTurn * k) / n,
      b: number = (humanRootClockTurn * (k + 1)) / n;
    const ja: ReturnType<typeof read> = read(a),
      jb: ReturnType<typeof read> = read(b);
    const checks: number[] = [
      sense * (sense + ja[3]),
      sense * (sense + jb[3]),
    ];
    if (ja[5] * jb[5] < 0)
      checks.push(
        sense * (sense + read(a - ((b - a) * ja[5]) / (jb[5] - ja[5]))[3]),
      );
    if (
      !checks.every(
        (value: number): boolean => Math.abs(value) !== Infinity && value > 0,
      )
    )
      throw new Error(
        what +
          " periodic clock derivative is not strictly positive in its declared direction",
      );
  }
  function at(c: number): readonly [number, number] {
    const row: ReturnType<typeof read> = read(c);
    return [row[0], sense * c + row[1]];
  }
  const base: number = at(0)[1];
  const maxDerivative: number =
    1 +
    (Math.max(
      ...coefficients
        .slice(n)
        .map((value: number, k: number): number =>
          Math.abs(coefficients[n + ((k + 1) % n)]! - value),
        ),
    ) *
      n) /
      humanRootClockTurn;
  function clock(phase: number): number {
    const target: number =
      base + sense * ((((sense * (phase - base)) % humanRootClockTurn) + humanRootClockTurn) % humanRootClockTurn);
    if (target === base) return 0;
    const c: number = AutoMovieEngineMath.bracketedRoot(
      (value: number): number => at(value)[1] - target,
      0,
      humanRootClockTurn,
      1e-12,
      64,
    );
    const residual: number = Math.abs(at(c)[1] - target);
    const budget: number =
      maxDerivative * 1e-12 +
      256 * Number.EPSILON * Math.max(1, Math.abs(target));
    if (
      Math.abs(c) === Infinity || c < 0 || c > humanRootClockTurn || Math.abs(residual) === Infinity || residual > budget
    )
      throw new Error(
        what + " angular inverse failed its numerical postcheck",
      );
    return c;
  }
  return { at, clock };
}
