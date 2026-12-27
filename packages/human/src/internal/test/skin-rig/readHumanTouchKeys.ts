import type { IAutoMovieStagedBody, IAutoMovieStagedCurve } from "@automovie/interface";

interface IDifference {
  readonly coordinate: number;
  readonly curve: number;
  readonly stored: number;
  readonly played: number;
}

interface IComparison {
  readonly second: number;
  readonly fixed: number;
  readonly keys: number;
  readonly missing: readonly number[];
  readonly different: number;
  readonly first: IDifference | null;
  readonly drivers: readonly [coordinate: number, stored: number | null, played: number][];
}

/**
 * Compare drivers at the contact instant before the branch selection. A scalar
 * piece starting there gives its value directly, even across a discontinuity.
 * A curve that merely spans the instant has no such witness. Do not replay it
 * or substitute the start of a neighbouring piece for a missing key.
 */
export function readHumanTouchKeys(
  { coordinates, still }: Pick<IAutoMovieStagedBody, "coordinates" | "still">,
  curves: readonly IAutoMovieStagedCurve[], second: number, values: ArrayLike<number>,
  followers: ReadonlySet<number>, selected: readonly number[],
): IComparison {
  let fixed: number = 0;
  let keys: number = 0;
  let different: number = 0;
  let first: IDifference | null = null;
  const missing: number[] = [];
  const chosen: ReadonlySet<number> = new Set(selected);
  const drivers: [number, number | null, number][] = [];
  for (let coordinate = 0; coordinate < coordinates.length; ++coordinate) {
    if (followers.has(coordinate)) continue;
    const curve: number = coordinates[coordinate]!;
    const played: number = values[coordinate]!;
    let stored: number | null;
    if (curve === -1) {
      stored = still[coordinate]!;
      ++fixed;
    } else {
      const { times, coefficients, width } = curves[curve]!;
      const piece: number = times.indexOf(second);
      if (piece >= 0 && piece < times.length - 1 && width === 1) {
        stored = coefficients[4 * piece]!;
        ++keys;
      } else {
        missing.push(coordinate);
        stored = null;
      }
    }
    if (chosen.has(coordinate)) drivers.push([coordinate, stored, played]);
    if (stored !== null && stored !== played) {
      ++different;
      first ??= { coordinate, curve, stored, played };
    }
  }
  return { second, fixed, keys, missing, different, first, drivers };
}
