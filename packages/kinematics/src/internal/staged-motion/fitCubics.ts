import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** How often a part is halved at most. */
const HALVINGS: number = 10;

/** Places in a piece at which it is compared. */
const SHARES: readonly number[] = [0.25, 0.5, 0.75];

/**
 * Lay cubics of three components through the values and rates of a function, each piece
 * halved until it is near enough at a quarter, the middle and three quarters.
 *
 * A piece that is still too coarse after ten halvings stays as it is.
 *
 * @param knots Seconds between which the function is smooth, rising, two at least.
 * @param read Values and rates per second at a second between two knots, for the part with
 *   the given number, seen from one side.
 * @param near Whether some values lie near enough to those of the function in a part.
 * @returns One curve for each three components.
 */
export function fitCubics(
  knots: readonly number[],
  read: (
    second: number,
    side: AutoMovieCompilerSide,
    part: number,
  ) => fitCubics.IState,
  near: (found: Float64Array, wanted: Float64Array, part: number) => boolean,
): readonly IAutoMovieStagedCurve[] {
  const times: number[] = [knots[0]!];
  const pieces: Float64Array[] = [];
  const width: number = read(knots[0]!, "right", 0).values.length;
  const lay = (
    part: number,
    start: number,
    end: number,
    first: fitCubics.IState,
    last: fitCubics.IState,
    halvings: number,
  ): void => {
    const piece: Float64Array = new Float64Array(4 * width);
    for (let component: number = 0; component < width; ++component)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        piece, 4 * component, end - start, first.values[component]!, first.rates[component]!, last.values[component]!, last.rates[component]!,
      );
    const inside: readonly fitCubics.IState[] = halvings === 0
      ? []
      : SHARES.map((share) =>
          read(start + share * (end - start), "right", part),
        );
    const fits: boolean = inside.every(({ values }, index) =>
      near(
        values.map((_, component) =>
          AutoMovieGeometryCubicPieceOperations.cubicValue(
            piece,
            4 * component,
            SHARES[index]! * (end - start),
          ),
        ),
        values,
        part,
      ),
    );
    if (fits) {
      times.push(end);
      pieces.push(piece);
      return;
    }
    const middle: number = start + 0.5 * (end - start);
    lay(part, start, middle, first, inside[1]!, halvings - 1);
    lay(part, middle, end, inside[1]!, last, halvings - 1);
  };
  for (const [part, start] of knots.slice(0, -1).entries()) {
    const end: number = knots[part + 1]!;
    lay(
      part,
      start,
      end,
      read(start, "right", part),
      read(end, "left", part),
      HALVINGS,
    );
  }
  const seconds: Float64Array = Float64Array.from(times);
  return Array.from(
    { length: width / 3 },
    (_, curve): IAutoMovieStagedCurve => ({
      kind: "place",
      width: 3,
      times: seconds,
      coefficients: Float64Array.from(
        pieces.flatMap((piece) =>
          Array.from(piece.subarray(12 * curve, 12 * curve + 12)),
        ),
      ),
    }),
  );
}
export namespace fitCubics {
  /** The function at one second. */
  export interface IState {
    /** The value of each component. */
    readonly values: Float64Array;

    /** Its change per second. */
    readonly rates: Float64Array;
  }
}
