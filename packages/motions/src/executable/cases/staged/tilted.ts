import type { IAutoMovieDirections } from "@automovie/interface";

/**
 * What an end holds on the skin: its place, and its normal within some degrees. It may turn about
 * that normal.
 *
 * A region of a body is round under the disc that marks it, so an end lies on it with a tilt.
 */
export function tilted(degrees: number): IAutoMovieDirections {
  const tilt = { type: "bounded", least: -degrees, most: degrees } as const;
  return { turnX: tilt, turnY: { type: "open" }, turnZ: tilt };
}
