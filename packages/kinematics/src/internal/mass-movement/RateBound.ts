import type { IFrameRates } from "../least-work/IFrameRates";

/**
 * Bounds of the rates of a frame over a part of a time.
 *
 * It is `shorter` where only a shorter part can have a bound, because an attitude may turn too far
 * over this one, and `null` where no part has one that begins with this one.
 */
export type RateBound = IFrameRates | "shorter" | null;
