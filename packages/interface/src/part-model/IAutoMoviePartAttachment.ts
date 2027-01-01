import type { IAutoMovieCompilerLocation } from "../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieStagingInterval } from "../staging/term/IAutoMovieStagingInterval";

/**
 * Timed port-to-port rigid attachment and release between two independent staged bodies.
 *
 * The scoped support and base ports identify the pair. The half-open staging
 * interval `[from, to)` distinguishes repeated attachments of that pair.
 * Reordering independent pairs preserves their identities.
 * At release, the carried body retains its instantaneous world pose,
 * linear velocity including angular lever arm (`v + omega x r`),
 * and angular velocity without duplicating collision ownership.
 */
export interface IAutoMoviePartAttachment {
  /** Half-open staging interval `[from, to)` during which `base` is rigidly carried by `support`. */
  readonly during: IAutoMovieStagingInterval;

  /** Supporting body and its outgoing port (`"support"` or `"both"`). */
  readonly support: IAutoMoviePartAttachment.IEndpoint;

  /** Carried body and its incoming port (`"base"` or `"both"`). */
  readonly base: IAutoMoviePartAttachment.IEndpoint;

  /**
   * Optional rigid mount clearance rule keeping the carried part at a stated
   * gap from named solids on the supporting body while remaining a separate
   * detachable body (#8824).
   */
  readonly mount?: IAutoMoviePartAttachment.IMount;

  /** Authored source location carried for diagnostics. */
  readonly location?: IAutoMovieCompilerLocation;
}

export namespace IAutoMoviePartAttachment {
  /** Named port on one staged body participating in a timed attachment. */
  export interface IEndpoint {
    /** Staging body id in the enclosing scene. */
    readonly body: string;

    /** Public port name exposed by `body`. */
    readonly port: string;

    /** Optional carrying site or joint name on `body` when mounting a rigid part (#8824). */
    readonly site?: string;
  }

  /** Clearance and sizing rule for mounting a rigid part on any supporting body (#8824). */
  export interface IMount {
    /**
     * Required clearance gap in metres from the carrying body's solids.
     *
     * @minimum 0
     */
    readonly gap: number;

    /** Optional solid ids on the supporting body checked for `gap`; absent checks all carrying solids. */
    readonly solids?: readonly string[];

    /** Optional map from carried part measure names to named body measures on the supporting body. */
    readonly bodyMeasures?: Readonly<Record<string, string>>;
  }
}
