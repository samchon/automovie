import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { traceMotionDemand } from "../internal/least-work/traceMotionDemand";

/**
 * Find what of a motion is ever read.
 *
 * An author asks it before a staging is refined: which joints and statements count for the
 * bodies in a picture, and which could change or go without anyone seeing it. The answer
 * also goes into `AutoMovieKinematicsMotionFolding.fold`, for a motion that is stored for
 * one shot alone. A compiled motion is folded whole, because any shot may show any of it.
 */
export namespace AutoMovieKinematicsMotionDemand {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** What reads what. */
    readonly reads: IAutoMovieResolvedReads;

    /**
     * What is shown, heard or stored of it. `null` reads every body over the
     * whole time.
     */
    readonly outputs: readonly IOutput[] | null;
  }

  /** Something that is read from the outside. */
  export interface IOutput {
    /** Number of the body. */
    readonly body: number;

    /** Numbers of its links, or `null` for all. */
    readonly links: Int32Array | null;

    /** Numbers of its channels among its coordinates, or `null` for all. */
    readonly channels: Int32Array | null;

    /** Number of the first moment at which it is read. */
    readonly from: number;

    /** Number of the last moment. */
    readonly to: number;
  }

  /** What has to exist. */
  export interface IDemand {
    /** Roots and coordinates that somebody reads. */
    readonly unknowns: readonly INeeded[];

    /** Numbers of the statements that count for what is read, rising. */
    readonly statements: Int32Array;

    /** Numbers of the statements that nothing read depends on, for the report. */
    readonly unread: Int32Array;
  }

  /** Roots and coordinates between two moments. */
  export interface INeeded {
    /** The body with its root and coordinates. */
    readonly unknown: IAutoMovieResolvedPart.IUnknown;

    /** Number of the first moment. */
    readonly from: number;

    /** Number of the last moment. */
    readonly to: number;
  }

  /**
   * Trace back from what is read to what has to be computed.
   *
   * It follows holders, statements that read other bodies, and conditions and required
   * goals, which are judged even where nobody looks. A coordinate that nobody reads needs
   * no curve and stands at its rest value. A demand never changes the value of what is
   * read: a body that is not shown but that pushes one that is belongs to it.
   *
   * A clearance needs both participants, including obstacles outside the picture. Without one,
   * a body that falls or swings by its own mechanics can meet solids that no statement names.
   * Which bodies do so is known only from the seconds, so this answer leaves such meetings out,
   * and `AutoMovieKinematicsStagingPlaying.play` adds them once it has set its clock.
   *
   * Where a balance is asked, joints that together move the centre of the mass by less
   * than a tenth of the tolerance are left out.
   *
   * Spans of one coordinate are joined where they surely overlap. Two whose order the
   * seconds alone will tell both stay in the list.
   *
   * It needs no second and no pose, and has no refusal. The cost grows with the
   * statements times what each reads.
   */
  export function trace(props: IProps): IAutoMovieStagingResult<IDemand> {
    return { success: true, value: traceMotionDemand(props) };
  }
}
