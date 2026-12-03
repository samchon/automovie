import type {
  IAutoMovieHumanArmGirth,
  IAutoMovieHumanArmPiece,
} from "@automovie/interface";

/**
 * The girth the arm asks for along its walk: the spans' knots laid end to end,
 * read by a monotone cubic (Fritsch and Carlson).
 *
 * Each span names the girth at its own sites (the biceps tape midway between
 * acromion and olecranon, the elbow tape over the olecranon, the forearm tape at
 * the belly, the wrist tape at stylion) and the observed shares of the tapes
 * between them, so each span rises or falls once. The monotone cubic keeps every
 * piece between its knot values whatever the tapes are, so no combination of
 * tapes makes a span overshoot, and it is C1 where two spans meet. A knot a
 * span copies from its neighbour is the neighbour's, and is kept once.
 */
export namespace AutoMovieHumanArmGirth {
  /**
   * The spans' knots in walk order, a shared boundary knot once.
   *
   * @param pieces The spans, proximal to distal.
   */
  export function prepareKnots(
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

  /** The same ordered knot stations for every wrist tape. */
  export interface IPreparedKnots {
    /** First station. */
    start: number;

    /** Last station. */
    end: number;

    /** Girth knots for one wrist tape. */
    atWrist: (wrist: number) => IAutoMovieHumanArmGirth.KnotsResult;
  }
}

/*
 * Walk lengths closer than this are one knot, mm: a copied boundary knot is exact to rounding.
 */
const MERGE: number = 1e-6;
