import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Find what of a motion is ever read. */
export namespace AutoMovieKinematicsMotionDemand {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** What reads what. */
    readonly reads: IAutoMovieResolvedReads;

    /**
     * What is shown, heard or stored of it. \`null\` reads every body over the
     * whole time.
     */
    readonly outputs: readonly IOutput[] | null;
  }

  /** Something that is read from the outside. */
  export interface IOutput {
    /** Number of the body. */
    readonly body: number;

    /** Numbers of its links, or \`null\` for all. */
    readonly links: Int32Array | null;

    /** Numbers of its channels, or \`null\` for all. */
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
   * It follows holders, statements that read other bodies, and conditions that are
   * asked. A coordinate that nobody reads needs no curve. A demand never changes
   * the value of what is read: a body that is not shown but that pushes one that is
   * belongs to it.
   *
   * It needs no second and no pose, and has no refusal. The cost grows with the
   * statements.
   */
  export function trace(props: IProps): IAutoMovieStagingResult<IDemand> {
    // @todo Walk from the outputs over holders and statements to roots and
    // coordinates. What nobody reads is then never laid, solved or stored.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsMotionDemand.trace", props);
  }
}
