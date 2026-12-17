import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentPassageForm } from "./IAutoMovieEnvironmentPassageForm";

/**
 * A straight walkable span between two anchors, outside any building's plan.
 *
 * It starts and ends at the middle of each anchor's landing, at the anchor's
 * height. An end at an opening takes the opening's clear passage: the span meets
 * the wall square, keeps inside the clear width, and is refused otherwise.
 */
export interface IAutoMovieEnvironmentPassage {
  /** Discriminator. */
  type: "passage";

  /** Anchor at one end. */
  from: string;

  /** Anchor at the other. */
  to: string;

  /** How it climbs. */
  form: IAutoMovieEnvironmentPassageForm;

  /**
   * Clear width, metres.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Thickness of the deck or of each tread, metres.
   *
   * @exclusiveMinimum 0
   */
  thickness: number;

  /**
   * Clear height that each opening at an end must give, metres; none asked when
   * absent.
   *
   * @exclusiveMinimum 0
   */
  headroom?: number;

  /** Its faces. */
  finish: IAutoMovieEnvironmentFinish;
}
