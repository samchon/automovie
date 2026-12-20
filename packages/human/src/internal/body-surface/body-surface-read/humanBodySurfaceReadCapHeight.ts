import { AutoMovieGeometryLoftPoint } from "@automovie/geometry";
import type { IAutoMovieLoftChain } from "@automovie/interface";

/** Read a retained true tip through the public Point0 owner. Stale or clipped ownership propagates its original failure; no private source domain or guessed endpoint is used. */
export function humanBodySurfaceReadCapHeight(
  target: IAutoMovieLoftChain,
  end: "bottom" | "top",
): number | null {
  const tip: IAutoMovieLoftChain["pole"] =
    target.pole?.end === end
      ? target.pole
      : target.opposite?.end === end
        ? target.opposite
        : undefined;
  if (tip?.source === undefined) return null;
  AutoMovieGeometryLoftPoint.point(target, tip.source.station, 0);
  return tip.source.station;
}
