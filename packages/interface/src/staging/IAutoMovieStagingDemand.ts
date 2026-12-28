import type { IAutoMovieTolerance } from "./term/IAutoMovieTolerance";

/**
 * What a consumer reads of a compiled staging, as data.
 *
 * Omitting a field requests the full declared result along that axis. A narrower
 * demand allows the compiler to skip work outside the requested outputs and
 * their dependencies. A coarser fitting tolerance can change the resulting
 * curves within its bounds. The motion names the parts left unread.
 */
export interface IAutoMovieStagingDemand {
  /**
   * Latest second on the clock of the staging that the consumer reads, in
   * staging seconds. Absent, the full declared duration of the staging.
   *
   * @minimum 0
   */
  readonly horizon?: number;

  /**
   * Coarsest consumer tolerance that may govern curve fitting and checking, such
   * as one derived from the closest view. Absent, the staging's declared
   * tolerance governs. Each component is bounded below by the staging's own
   * declared tolerance. A coarser time allowance does not change the clock
   * used to order keys, distinguish moments or decide when statements apply.
   */
  readonly tolerance?: Partial<IAutoMovieTolerance>;

  /**
   * Bodies (by declared id) and optional links or coordinates that the consumer
   * reads. Absent, every body and coordinate of the staging is read.
   */
  readonly outputs?: readonly IAutoMovieStagingDemand.IOutput[];

  /**
   * Whether the full staging report is requested. Absent or `true`, the report
   * is built; `false` skips report computation when only the motion is needed.
   */
  readonly report?: boolean;
}
export namespace IAutoMovieStagingDemand {
  /** One body output read by a consumer. */
  export interface IOutput {
    /** Declared id of the body in the staging. */
    readonly body: string;

    /** Declared link ids read on this body, or absent for all links. */
    readonly links?: readonly string[];

    /** Declared coordinate names read on this body, or absent for all coordinates. */
    readonly channels?: readonly string[];
  }
}
