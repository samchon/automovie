import type { IAutoMovieShapeWeight } from "@automovie/interface";

/**
 * Follow a weight of the face with a factor that goes evenly from `rest` to `full`.
 *
 * @param channel Its id in the rig.
 * @param full The factor at the full weight, 1 without a statement.
 * @param rest The factor at rest, 0 without a statement.
 */
export function follow(
  channel: string,
  full: number = 1,
  rest: number = 0,
): IAutoMovieShapeWeight.IFactor {
  return {
    coordinate: { of: channel },
    curve: { points: [{ source: 0, output: rest }, { source: 1, output: full }] },
  };
}
