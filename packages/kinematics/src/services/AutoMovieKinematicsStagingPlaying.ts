import type {
  IAutoMovieStagingAnswer,
  IAutoMovieStagingAudit,
  IAutoMovieStagingReport,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IPlayedStaging } from "../internal/staging-playing/IPlayedStaging";
import type { IStagingPlay } from "../internal/staging-playing/IStagingPlay";
import { compileStagingMotion } from "../internal/staging-playing/compileStagingMotion";
import { judgeAnswer } from "../internal/staging-playing/judgeAnswer";
import { reportPlayed } from "../internal/staging-playing/reportPlayed";
import { tellRound } from "../internal/staging-playing/tellRound";
import type { AutoMovieKinematicsStepPlaying } from "./AutoMovieKinematicsStepPlaying";

/** Play a whole staging from one decision to the next, and tell what its motion does not reach. */
export namespace AutoMovieKinematicsStagingPlaying {
  /** What is asked of whoever plays a whole staging. */
  export type IProps = IStagingPlay;

  /** What the staging reads of a rig beside its joints and solids. */
  export type IRigAsked = IStagingPlay.IRigAsked;

  /** A motion that was played, before its findings are gathered. */
  export type ISeen = IStagingPlay.ISeen;

  /**
   * The motion of a staging with everything that its report, its loads and another edition of it need, so
   * that none of these plays it again.
   */
  export type IPlayed = IPlayedStaging;

  /** The report of a played staging, with a finding for everything in it that is not as declared. */
  export interface IReported {
    readonly report: IAutoMovieStagingReport;

    /** Findings at places of the declaration. Those of the motion are not among them. */
    readonly findings: readonly AutoMovieKinematicsStepPlaying.IFinding[];
  }

  /**
   * Play a staging from one decision to the next and write its motion.
   *
   * It gives a motion whenever the declaration could be read. Where no movement comes out, every body stands
   * where it begins, and a finding says so. The report is worked out by {@link report} when it is asked for.
   *
   * A demand of one point has a knot there in the fits behind the output, so each of them has the value and
   * the rate of its original law at that second. Playback reads the written curves and solves nothing.
   *
   * What it can take over from an earlier edition comes in as `before`. It keeps nothing by itself.
   */
  export function play(props: IProps): IAutoMovieStagingResult<IPlayed, IPlayed | null> {
    return compileStagingMotion(props);
  }

  /** Work out the report of a played staging. */
  export function report(
    passes: AutoMovieKinematicsStepPlaying.IPasses,
    played: IPlayed,
  ): IReported {
    return reportPlayed(passes, played);
  }

  /**
   * Whether what was declared holds by one answer of a report, or `null` for a wish, whose miss is no fault.
   *
   * It is the only rule for this. The findings of {@link report} make an error of what fails here, so whoever
   * judges a report by itself asks the same rule. A relation, a path, a limit of a rig or a distance that
   * yielded to something stronger is missed as well.
   *
   * @param isWish Whether the whole statement is a wish. An answer can also be one by itself.
   */
  export function judge(
    answer: IAutoMovieStagingAnswer,
    isWish: boolean,
  ): IAutoMovieStagingAudit.State | null {
    return judgeAnswer(answer, isWish);
  }

  /**
   * Tell of rounds that stopped at their limit before they settled, as {@link report} tells of them.
   *
   * The witness of the finding names the work and its bodies.
   *
   * @param segments The place at which it is told.
   */
  export function tellRounds(
    rounds: IAutoMovieStagingReportRound,
    segments: readonly (string | number)[],
  ): AutoMovieKinematicsStepPlaying.IFinding {
    return tellRound(rounds, segments);
  }
}
