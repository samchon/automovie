import type { IAutoMovieMotionHumanEnsemblePlaceRule } from "./IAutoMovieMotionHumanEnsemblePlaceRule";

/** Starting places given by a rule over the member index. */
export interface IAutoMovieMotionHumanEnsembleRulePlaces {
  /** Discriminator: a rule. */
  type: "rule";

  /** The rule. */
  read: IAutoMovieMotionHumanEnsemblePlaceRule;

  /** Absent from a rule. */
  values?: never;
}
