import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Decide whose movement is settled first where bodies read each other. */
export namespace AutoMovieKinematicsStretchOrder {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments and the phases between them. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /** What reads what. */
    readonly reads: IAutoMovieResolvedReads;

    /**
     * Contacts whose second is still to be found. The schedule holds a provisional second
     * for them, which looks like any other. Empty when all are found.
     */
    readonly open: readonly IOpen[];
  }

  /** A contact with a body that moves, at a second that is still to be found. */
  export interface IOpen {
    /** Number of the moment of the contact. */
    readonly moment: number;

    /** Number of the moment at which the body that goes there leaves. */
    readonly from: number;

    /** Number of the last moment at which it can arrive. */
    readonly to: number;
  }

  /** The time of one body between two moments at which it is cut. */
  export interface IStretch {
    /** Number of the body. */
    readonly body: number;

    /** Number of the moment at which it begins. */
    readonly from: number;

    /** Number of the moment at which it ends. */
    readonly to: number;
  }

  /** Stretches that are worked on together. */
  export interface IStep {
    /** The stretches. Several bodies are here when they read each other at one moment. */
    readonly stretches: readonly IStretch[];

    /** Numbers of the steps that are finished before. All are smaller than its own. */
    readonly after: Int32Array;
  }

  /**
   * Cut the time of the bodies where one reads another, and order the pieces.
   *
   * Three cases cover all:
   *
   * - A body that goes to a target which does not depend on it comes second. The
   *   target's movement up to that moment is finished first.
   * - Bodies that depend on each other at one moment are one step. Their poses
   *   there are one solve, and nobody is first.
   * - Bodies that depend on each other at different moments follow the time. What
   *   is read becomes a fixed place and speed of the body that was read, and
   *   nothing later moves it.
   *
   * So nothing is repeated until two bodies agree. What a contact does to a body
   * begins behind its moment, and only that stretch waits for the other body.
   * What is not finished when it is read is read from its base.
   *
   * A body that goes to a contact in `open` waits for its target up to `to`, because
   * the second is found from the whole movement of the target until then. What hangs on
   * the contact waits for the body that goes there. A wait that would close a ring is
   * left out. The order is asked again when the second is found.
   *
   * It rests on names, joints and moments alone and is known before any base is
   * laid. Every body is covered over the time in which it exists. It has no
   * refusal. The cost grows with the readings between bodies.
   */
  export function order(props: IProps): IAutoMovieStagingResult<readonly IStep[]> {
    // @todo Cut each body at the moments at which another one reads it, repeat
    // until no cut is added, join what waits for each other and order the rest. A
    // target that moves is then finished before the one that goes to it.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsStretchOrder.order", props);
  }
}
