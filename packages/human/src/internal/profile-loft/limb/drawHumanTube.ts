import {
  AutoMovieGeometrySolidVector as V,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { placeHumanSketches } from "./placeHumanSketches";

/**
 * Draw a tube whose ends are free or lie inside another part.
 *
 * @param turns Directions of the points of each sketch, in degrees.
 * @param lay Shape a selected skin point without changing the row used to measure the next step.
 * @param step Two sketches lie this far apart at most, in millimetres.
 * @param tapes Ordered places whose measured sections must survive the drawing.
 * @param stride Predict the step on smooth spans between tapes. Leave off for a
 *   tube whose skin can cross the step and return inside it within one span.
 */
export function drawHumanTube(
  tube: Pick<IHumanLimbTube, "reach" | "at">, turns: readonly number[], step: number, detail: number,
  lay: (place: number, turn: number, bare: AutoMovieVector3Tuple) => AutoMovieVector3Tuple = tube.at,
  tapes: readonly number[] = [],
  stride: boolean = false,
): AutoMovieGeometryLoftAssembly.ISketch {
  const { from, to } = tube.reach;
  const rows: AutoMovieVector3Tuple[][] = [];
  const places: number[] = placeHumanSketches.across(
    tube,
    turns,
    step,
    [from + CLOSE, to - CLOSE],
    tapes,
    (place, row) => {
      rows.push(lay === tube.at ? row : turns.map((turn, i) => lay(place, turn, row[i]!)));
    },
    stride,
  );
  const close = (place: number): AutoMovieVector3Tuple =>
    V.scale(
      turns.reduce<AutoMovieVector3Tuple>(
        (sum, turn) => {
          const bare = tube.at(place, turn);
          return V.add(sum, lay === tube.at ? bare : lay(place, turn, bare));
        },
        [0, 0, 0],
      ),
      1 / turns.length,
    );
  return { detail, rows, places, start: close(from), end: close(to) };
}

/** A round end is sketched up to this share of a bone before it closes in a point. */
const CLOSE: number = 0.004;
