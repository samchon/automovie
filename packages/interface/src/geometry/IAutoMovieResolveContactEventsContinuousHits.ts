import type { IAutoMovieResolveContactEvents } from "./IAutoMovieResolveContactEvents";

/** The proved earliest contact and its tied pair samples. */
export interface IAutoMovieResolveContactEventsContinuousHits {
  /** Marks a completed proof. */
  readonly success: true;
  /** Discriminates proved contacts. */
  readonly type: "hits";
  /** Common covered sample second. The bracket encloses the actual contact. */
  readonly time: number;
  /** The earliest contact of each tied pair. */
  readonly hits: readonly IAutoMovieResolveContactEvents.IContinuousHit[];
}
