import type { IWayPart } from "./IWayPart";

/** The integral of the squared second derivative over all components. */
export function bendingOf({ times, coefficients }: IWayPart): number {
  const cubics: number = coefficients.length / 4 / (times.length - 1);
  let sum: number = 0;
  for (let cubic: number = 0; cubic < coefficients.length / 4; ++cubic) {
    const piece: number = Math.floor(cubic / cubics);
    const u: number = times[piece + 1]! - times[piece]!;
    const [second, third] = [
      coefficients[4 * cubic + 2]!,
      coefficients[4 * cubic + 3]!,
    ];
    sum +=
      u * (4 * second * second +
      u * (12 * second * third +
      12 * u * third * third));
  }
  return sum;
}
