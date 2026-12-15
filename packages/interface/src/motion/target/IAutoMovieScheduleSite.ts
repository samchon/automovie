import type { IAutoMovieComposition } from "../schedule/IAutoMovieComposition";

/** Authored placement that requested a Schedule operation. */
export interface IAutoMovieScheduleSite {
  /** Zero-based intent slot in authored order, before any demanded placement. */
  readonly slot: number;
  /** Film second at which placement was attempted. */
  readonly start: number;
  /** The intent or alignment node being placed. */
  readonly placement: IAutoMovieComposition;
  /** Requested occurrence of the named track event, counted from zero. */
  readonly ordinal?: number;
}
