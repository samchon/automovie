import type { IAutoMoviePartAxis } from "./IAutoMoviePartAxis";
import type { IAutoMoviePartFixed } from "./IAutoMoviePartFixed";
import type { IAutoMoviePartRef } from "./IAutoMoviePartRef";
import type { IAutoMoviePartUse } from "./IAutoMoviePartUse";

/**
 * Reusable assembly joining named child part occurrences and exposing explicit public maps.
 */
export interface IAutoMoviePartAssembly {
  readonly type: "assembly";

  /** Local occurrence key in `uses` anchoring this assembly's root link. */
  readonly base: string;

  /** Named child occurrences, keyed by literal local occurrence name. */
  readonly uses: Readonly<Record<string, IAutoMoviePartUse>>;

  /** Rigid and articulated structural joins between child occurrence ports. */
  readonly joins: Readonly<Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis>>;

  /** Public ports forwarded from child occurrences. Absent exposes no ports. */
  readonly ports?: Readonly<Record<string, IAutoMoviePartRef>>;

  /**
   * Public controls published by this assembly: a forwarded child control reference,
   * a local joint key, or a local channel name. Absent exposes no controls.
   */
  readonly controls?: Readonly<Record<string, IAutoMoviePartAssembly.Control>>;

  /** Public usable sites forwarded from child occurrences. Absent exposes no sites. */
  readonly sites?: Readonly<Record<string, IAutoMoviePartRef>>;
}

export namespace IAutoMoviePartAssembly {
  /** Local joint exported as a public control. */
  export interface IJointControl {
    readonly joint: string;
  }

  /** Local channel exported as a public control. */
  export interface IChannelControl {
    readonly channel: string;
  }

  /** Target of one public assembly control entry. */
  export type Control = IAutoMoviePartRef | IJointControl | IChannelControl;
}
