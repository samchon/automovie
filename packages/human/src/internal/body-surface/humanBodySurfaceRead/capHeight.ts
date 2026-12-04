import { AutoMovieEngineLoftPoint } from "@automovie/engine";
import type { IAutoMovieLoftChain } from "@automovie/interface";

export function capHeight(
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
  AutoMovieEngineLoftPoint.point(target, tip.source.station, 0);
  return tip.source.station;
}
