import type { IAutoMovieRouteManner } from "../IAutoMovieRouteManner";
import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentPassageForm } from "./IAutoMovieEnvironmentPassageForm";
import type { IAutoMovieEnvironmentPassageStop } from "./IAutoMovieEnvironmentPassageStop";

/**
 * A walkable span between two anchors, outside any building's plan, straight or
 * over further anchors, with corners or bends.
 *
 * It starts and ends at the middle of each anchor's landing, at the anchor's
 * height. An end at an opening takes the opening's clear passage, unless `fit`
 * leaves it out: the span meets the wall square and keeps inside the clear width.
 * One that does not is laid as stated, with a finding.
 *
 * Its anchors are `from` and `to`, the middles of its landings.
 */
export interface IAutoMovieEnvironmentPassage {
  /** Discriminator. */
  type: "passage";

  /** Support from one end through the intermediate anchors to the other. Omission means floor. */
  support?: IAutoMovieRouteManner.Support;

  /** Allowed traversal. Omission permits either direction. */
  direction?: "from-to" | "to-from" | "both";

  /** Anchor at one end. */
  from: readonly [entry: string, ...anchors: string[]];

  /** Anchor at the other. */
  to: readonly [entry: string, ...anchors: string[]];

  /**
   * The places that it goes over in turn, from `from` to `to`. It is straight
   * between two of them and their bends. Where they leave no room for its landings
   * and bends, it is laid without these, with a finding. Absent, it goes straight.
   */
  over?: readonly IAutoMovieEnvironmentPassageStop[];

  /**
   * The ends that must take an opening's clear passage. A finding tells when the
   * anchor of such an end is no opening. An end not listed lands on its anchor
   * alone, with no check of the opening. Absent, every end whose anchor is an
   * opening takes its clear passage.
   *
   * @uniqueItems
   */
  fit?: readonly ("from" | "to")[];

  /** How it climbs. */
  form: IAutoMovieEnvironmentPassageForm;

  /**
   * Clear width at both ends, metres, and wherever a place between them states
   * none.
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
