import type { IAutoMovieMotionHumanDefenceOutcome } from "@automovie/interface";

/** An answer's start, or the outcomes that plausible timing does reach. */
export type IHumanAnswerDecision =
  | IHumanAnswerDecision.ISuccess
  | IHumanAnswerDecision.IFailure;

export namespace IHumanAnswerDecision {
  /** The answer starts. */
  export interface ISuccess {
    success: true;

    /** The film second the answer starts moving. */
    start: number;

    /** The reaction time used, seconds. */
    reaction: number;

    /** The lead used, seconds. */
    lead: number;
  }

  /** No plausible reaction and lead give the outcome asked for. */
  export interface IFailure {
    success: false;

    /** The outcomes they give. */
    reachable: IAutoMovieMotionHumanDefenceOutcome.Outcome[];

    /** The margins they give, seconds. */
    margins: readonly [number, number];
  }
}
