import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieHumanSegmentFrame } from "./AutoMovieHumanSegmentFrame";

/**
 * The thumb's Neutral-0 line at the carpometacarpal joint, whatever skin
 * representation tests it.
 *
 * Neutral-0 measures the thumb from its adducted position, against the hand in
 * the hand's plane and in the plane square to it (DGUV F 4030). A thumb laid
 * exactly along the index metacarpal swings its own skin through the thenar and
 * the palm, so the neutral is the nearest direction to the index metacarpal's
 * at which the thumb's skin past its root stays out of the hand's. The
 * candidates lie on the least turn from the thumb's own direction to the index
 * line: the turn's share is scanned down from the whole in steps of
 * {@link STEP}, and the first clear candidate is the line. The caller owns the
 * skins and the clearance test, so the rigged chain rings and the continuous F1
 * sheets apply one rule.
 */
export namespace AutoMovieHumanThumbAdduction {
  /**
   * Step of the share scanned from the index line back toward the thumb's own
   * direction, a fraction of the whole turn.
   */
  export const STEP: number = 0.02;

  /** A scanned candidate. */
  export interface ICandidate {
    /** Share of the turn from the thumb's own direction to the index line. */
    share: number;

    /** The unit direction the thumb would lie along. */
    along: AutoMovieVector3Tuple;
  }

  /**
   * The nearest clear candidate to the index line.
   *
   * @param own The thumb metacarpal's present unit direction, distal.
   * @param index The index metacarpal's unit direction, distal.
   * @param clear Whether the thumb's skin turned rigidly about its joint onto
   *   `along` stays out of the hand's.
   * @returns The first clear candidate, or the thumb's own direction at share 0
   *   when none is clear.
   */
  export function line(
    own: AutoMovieVector3Tuple,
    index: AutoMovieVector3Tuple,
    clear: (along: AutoMovieVector3Tuple) => boolean,
  ): ICandidate {
    const steps: number = Math.round(1 / STEP);
    for (let k: number = steps; k > 0; k--) {
      const share: number = k / steps;
      const along: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
        AutoMovieHumanSegmentFrame.add(
          AutoMovieHumanSegmentFrame.scale(own, 1 - share),
          AutoMovieHumanSegmentFrame.scale(index, share),
        ),
      );
      if (clear(along)) return { share, along };
    }
    return { share: 0, along: own };
  }
}
