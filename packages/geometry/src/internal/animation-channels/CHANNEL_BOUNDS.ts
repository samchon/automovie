import type { IAutoMovieLightChannelBounds } from "@automovie/interface";

/** The ranges that the numbers of a channel take. */
export const CHANNEL_BOUNDS: Readonly<
  Record<"any" | "fromZero" | "aboveZero" | "share", IAutoMovieLightChannelBounds>
> = {
  /** Any number. */
  any: { min: -Infinity, max: Infinity, inclusiveMin: true },

  /** Zero or more. */
  fromZero: { min: 0, max: Infinity, inclusiveMin: true },

  /** More than zero. */
  aboveZero: { min: 0, max: Infinity, inclusiveMin: false },

  /** A share from none to all. */
  share: { min: 0, max: 1, inclusiveMin: true },
};
