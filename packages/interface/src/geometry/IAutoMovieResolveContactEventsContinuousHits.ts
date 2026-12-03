import type { IAutoMovieResolveContactEvents } from "./IAutoMovieResolveContactEvents";

/** The proved earliest contact and its tied pair samples. */
export interface IAutoMovieResolveContactEventsContinuousHits {
  readonly success: true;
  readonly type: "hits";
  /** Common covered sample second. The bracket encloses the actual contact. */
  readonly time: number;
  readonly hits: readonly IAutoMovieResolveContactEvents.IContinuousHit[];
}
