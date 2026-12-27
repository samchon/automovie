import type { IAutoMovieCompilerLocation } from "../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieStagingInterval } from "../staging/term/IAutoMovieStagingInterval";

/**
 * Timed port-to-port rigid attachment and release between two independent staged bodies.
 *
 * Active across the half-open interval `[from, to)`. At release, the carried body retains its
 * instantaneous world pose, linear velocity including angular lever arm (`v + omega x r`),
 * and angular velocity without duplicating collision ownership.
 */
export interface IAutoMoviePartAttachment {
  /** Half-open staging interval `[from, to)` during which `base` is rigidly carried by `support`. */
  readonly during: IAutoMovieStagingInterval;

  /** Supporting body and its outgoing port (`"support"` or `"both"`). */
  readonly support: IAutoMoviePartAttachment.IEndpoint;

  /** Carried body and its incoming port (`"base"` or `"both"`). */
  readonly base: IAutoMoviePartAttachment.IEndpoint;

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
  }
}
