import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** The way of one track. */
export interface ILaidTrack {
  /** The curve, or `null` when nothing moves. */
  readonly curve: IAutoMovieStagedCurve | null;

  /** The targets at which it turns back. */
  readonly turns: readonly number[];
}
