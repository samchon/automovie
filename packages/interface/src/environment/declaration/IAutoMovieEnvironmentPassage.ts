import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentPassageForm } from "./IAutoMovieEnvironmentPassageForm";

/**
 * A straight walkable span between two anchors, outside any building's plan.
 *
 * It starts and ends at the middle of each anchor's landing, at the anchor's
 * height. An end at an opening takes the opening's clear passage, unless `fit`
 * leaves it out: the span meets the wall square, keeps inside the clear width,
 * and is refused otherwise.
 *
 * Its anchors are `from` and `to`, the middles of its landings.
 */
export interface IAutoMovieEnvironmentPassage {
  /** Discriminator. */
  type: "passage";
  /** Allowed traversal. Omission permits either direction. */
  direction?: "from-to" | "to-from" | "both";

  /** Anchor at one end. */
  from: readonly [entry: string, ...anchors: string[]];

  /** Anchor at the other. */
  to: readonly [entry: string, ...anchors: string[]];

  /**
   * The ends that must take an opening's clear passage. Such an end is refused
   * when its anchor is no opening, and an end not listed lands on its anchor
   * alone, with no check of the opening. Absent, every end whose anchor is an
   * opening takes its clear passage.
   *
   * @uniqueItems
   */
  fit?: readonly ("from" | "to")[];

  /** How it climbs. */
  form: IAutoMovieEnvironmentPassageForm;

  /**
   * Clear width, metres.
   *
   * @exclusiveMinimum 0
   */
  width: number;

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
