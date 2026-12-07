import type { IAutoMovieHumanArmGirth, IAutoMovieHumanArmPiece } from "@automovie/interface";
import type { AutoMovieHumanArmGirth } from "../../../generation/AutoMovieHumanArmGirth";

/**
 * The spans' knots in walk order, a shared boundary knot once.
 *
 * @param pieces The spans, proximal to distal.
 */
export function humanArmGirthPrepareKnots(
  pieces: readonly IAutoMovieHumanArmPiece[],
): IPreparedKnots {
  let first: number | undefined;
  let previous: number | undefined;
  const owned = pieces.map((piece: IAutoMovieHumanArmPiece) => {
    const indices: number[] = [];
    piece.knots.forEach(([s], index: number): void => {
      // The distal span's first knot is the proximal span's last.
      if (previous === undefined || s - previous > MERGE) {
        first ??= s;
        previous = s;
        indices.push(index);
      }
    });
    return { indices, knots: piece.knots, girthsAtWrist: piece.girthsAtWrist };
  });
  return {
    start: first!,
    end: previous!,
    atWrist: (wrist: number): IAutoMovieHumanArmGirth.KnotsResult =>
      owned.flatMap(
        ({ indices, knots, girthsAtWrist }): [number, number][] => {
          const girths: readonly number[] | undefined = girthsAtWrist?.(wrist);
          return indices.map((index: number): [number, number] => [
            knots[index]![0],
            girths === undefined ? knots[index]![1] : girths[index]!,
          ]);
        },
      ),
  };
}

type IPreparedKnots = AutoMovieHumanArmGirth.IPreparedKnots;

/**
 * Walk lengths closer than this are one knot, mm: a copied boundary knot is exact to rounding.
 */
const MERGE: number = 1e-6;
