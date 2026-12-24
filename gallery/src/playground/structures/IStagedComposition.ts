import type { IAutoMovieDeclaration, IAutoMovieError, IAutoMovieStaging } from "@automovie/interface";

import type { IStagedAct } from "./IStagedAct";

/** A composition as the compiler takes it, with what the page needs to draw and label it. */
export interface IStagedComposition {
  /** Bodies, acts and what the scene expects. */
  readonly staging: IAutoMovieStaging;

  /** The models and persons that the bodies name, and that are drawn for them. */
  readonly declarations: readonly IAutoMovieDeclaration[];

  /** The acts in the order of the composition, for the timeline. */
  readonly acts: readonly IStagedAct[];

  /** What is wrong with a body or an act, each located at its subject. */
  readonly findings: readonly IAutoMovieError[];

  /** The bodies and acts that are missing because of a finding. */
  readonly omitted: readonly string[];

  /**
   * Statements that nothing can reach and that say so, by their ids joined with slashes. A miss of
   * one of them is what the composition shows, such as a hand that stops short of a far place.
   */
  readonly misses?: readonly string[];
}
