import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Let curves with equal knots hold one list of them. */
export function shareKnots(
  curves: readonly (IAutoMovieStagedCurve | null)[],
): (IAutoMovieStagedCurve | null)[] {
  const lists = new Map<string, Float64Array>();
  return curves.map(
    (curve: IAutoMovieStagedCurve | null): IAutoMovieStagedCurve | null => {
      if (curve === null) return null;
      const key: string = curve.times.join();
      const times: Float64Array = lists.get(key) ?? curve.times;
      lists.set(key, times);
      return times === curve.times ? curve : { ...curve, times };
    },
  );
}
