import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Tell for each piece of a way whether it stands there. All do on a way that never moves. */
export function listStands(way: IAutoMovieStagedCurve): readonly boolean[] {
  const moved: readonly number[] = Array.from(
    { length: way.times.length - 1 },
    (_, piece) => {
      const length: number = way.times[piece + 1]! - way.times[piece]!;
      return [0, 1, 2].reduce((sum, c) => {
        const [, slope, bend, third]: Float64Array = way.coefficients.subarray(
          4 * (3 * piece + c),
          4 * (3 * piece + c) + 4,
        );
        return sum + length * (Math.abs(slope!) + length * (Math.abs(bend!) + length * Math.abs(third!)));
      }, 0);
    },
  );
  const most: number = moved.reduce((a, b) => Math.max(a, b), 0);
  return moved.map((one) => one <= STANDING * most);
}

/** Share of the longest piece below which a piece is the rounding of a stand. */
const STANDING = 1e-9;
