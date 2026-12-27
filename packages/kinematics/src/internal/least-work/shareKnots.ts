import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Let curves with equal knots hold one list of them. */
export function shareKnots(
  curves: readonly (IAutoMovieStagedCurve | null)[],
): (IAutoMovieStagedCurve | null)[] {
  const lists: Float64Array[] = [];
  return curves.map(
    (curve: IAutoMovieStagedCurve | null): IAutoMovieStagedCurve | null => {
      if (curve === null) return null;
      const times: Float64Array | undefined = lists.find((one) =>
        isSame(one, curve.times),
      );
      if (times === undefined) lists.push(curve.times);
      return times === undefined || times === curve.times
        ? curve
        : { ...curve, times };
    },
  );
}

/** Most lists differ in their count or at one end, so these are compared first. */
function isSame(one: Float64Array, other: Float64Array): boolean {
  const last: number = one.length - 1;
  return one === other || (
    one.length === other.length &&
    one[last] === other[last] &&
    one.every((time, index) => time === other[index])
  );
}
