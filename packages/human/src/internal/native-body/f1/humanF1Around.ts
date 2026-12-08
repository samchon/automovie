import type { IAutoMovieConstructionPortLoop } from "@automovie/interface";

import { buildHumanPortLoopFromOutline } from "../port-loop/buildHumanPortLoopFromOutline";

/** Build an F1 legacy port loop from a chart outline via `buildHumanPortLoopFromOutline`. */
export function humanF1Around(
  outline: [number, number][],
  columns: number,
  margin: number | ((clock: number) => number),
  radius: number,
  sense: 1 | -1,
): IAutoMovieConstructionPortLoop {
  return buildHumanPortLoopFromOutline(outline, columns, margin, radius, sense);
}
