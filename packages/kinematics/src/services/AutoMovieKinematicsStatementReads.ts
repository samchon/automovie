import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { findReads } from "../internal/staging-reading/findReads";

/** Find what each statement depends on, and what depends on each joint. */
export namespace AutoMovieKinematicsStatementReads {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;
  }

  /**
   * List what statements read and what reads each root and coordinate.
   *
   * The lists follow from the joints alone: a frame reads every coordinate
   * between the root and its link, a common centre of mass reads all of them,
   * and the distance between two frames of one body leaves out what lies above
   * both, because that moves them together. So the lists are complete, and an
   * entry may still have no effect in a certain pose.
   *
   * A target on another body is read like any other frame, and is marked, so that
   * the body which goes there can be told from the one that is waited for.
   *
   * It needs no solved pose and no second, and is asked once for a staging. A
   * staging that was read always has an answer. The cost grows with the frames of
   * the statements and the depth of their links.
   */
  export function find(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieResolvedReads> {
    return { success: true, value: findReads(props.staging) };
  }
}
