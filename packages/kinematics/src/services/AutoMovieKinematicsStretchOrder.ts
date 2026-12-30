import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { bindStretches } from "../internal/solve-order/bindStretches";
import { orderStretches } from "../internal/solve-order/orderStretches";
import { prepareSets } from "../internal/solve-order/prepareSets";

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

    /**
     * Number of the moment before which every movement is finished. Absent, it is the begin
     * of the staging, and nothing is finished.
     */
    readonly begin?: number;

    /** Loose things that are run together, in any order. Absent, none. */
    readonly requests?: readonly IRequest[];
  }

  /** Loose things that move by themselves and are run together. */
  export interface IRequest {
    /**
     * Numbers of the bodies that lead them. Their movement comes first. The number of
     * bodies plus the number of another request names that request.
     */
    readonly leaders: Int32Array;

    /** Numbers of the statements that read one of them. What moves for these comes later. */
    readonly readers: Int32Array;

    /** Goals that read a completed run at a later moment, even outside the goal's own interval. */
    readonly held?: readonly { readonly statement: number; readonly moment: number }[];

    /** Number of the moment at which the run begins. */
    readonly from: number;

    /** Number of the moment at which it ends. */
    readonly to: number;
  }

  /** The time of one request between two moments at which it is cut. */
  export interface IRun {
    /** Number of the request. */
    readonly request: number;

    /** Number of the moment at which it begins. */
    readonly from: number;

    /** Number of the moment at which it ends. */
    readonly to: number;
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
    /** The stretches. Several bodies are here when they read each other at the same time. */
    readonly stretches: readonly IStretch[];

    /** The runs of loose things, behind the stretches of the same step. */
    readonly runs: readonly IRun[];

    /** Numbers of the steps that are finished before. All are smaller than its own. */
    readonly after: Int32Array;
  }

  /**
   * Cut the time of the bodies where they wait for each other, and order the pieces.
   *
   * Three cases cover all:
   *
   * - A body that goes to a target which does not depend on it comes second. The
   *   target's whole movement is finished first, and neither of them is cut.
   * - Bodies that read each other only while each reads the other are one step.
   *   Their poses there are one solve, nobody is first, and they stay whole.
   * - Bodies that depend on each other at different moments follow the time. What
   *   is read becomes a fixed place and speed of the body that was read, and
   *   nothing later moves it. No stretch waits for one that ends later than itself.
   *
   * So nothing is repeated until two bodies agree. What a contact does to a body
   * begins behind its moment, and only that stretch waits for the other body.
   * What is not finished when it is read is read from its base. A value that is
   * kept from a later moment is normally previewed before all movements.
   * A goal can wait for the complete flight of an independent target, so
   * its later place includes the motion after its starting pose.
   *
   * A body that goes to a contact in `open` waits for its target up to `to`, because
   * the second is found from the whole movement of the target until then. What hangs on
   * the contact waits for the body that goes there. A wait that would close a ring is
   * left out. The order is asked again when the second is found.
   *
   * Loose things that are run together are ordered as one body is: they read their
   * leaders over their whole life. When a leader reads them at the same time, both are
   * in one step.
   *
   * Behind `begin` only what is left is ordered. What a body reads there or before is
   * finished and is waited for by nobody. A body that exists already goes on from that
   * moment, and one that begins at it is new.
   *
   * It rests on names, joints and moments alone and is known before any base is
   * laid. Every body is covered over the time in which it exists behind `begin`. It has
   * no refusal. The cost grows with the readings between bodies.
   */
  export function order(
    props: IProps,
  ): IAutoMovieStagingResult<readonly IStep[]> {
    return orderStretches(props, prepareSets(props.staging, props.reads));
  }

  /**
   * Order the stretches of one staging, whose times are set again and again.
   *
   * Who needs whom under a set of statements hangs on no second, so it is found once for each form
   * that the staging takes. Each answer equals that of `order`. What is kept lives as long
   * as the one who binds it.
   */
  export function bind(): typeof order {
    return bindStretches();
  }
}
