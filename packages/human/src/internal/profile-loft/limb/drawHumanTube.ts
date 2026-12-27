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
 * @param lay Skin where the tube passes into another part. Without it the tube has its own.
 * @param step Two sketches lie this far apart at most, in millimetres.
 * @param tapes Ordered places whose measured sections must survive the drawing.
 */
export function drawHumanTube(
  tube: Pick<IHumanLimbTube, "reach" | "at">, turns: readonly number[], step: number, detail: number,
  lay: IHumanLimbTube["at"] = tube.at, tapes: readonly number[] = [],
): AutoMovieGeometryLoftAssembly.ISketch {
  const { from, to } = tube.reach;
  const rows: AutoMovieVector3Tuple[][] = [];
  const places = placeHumanSketches.across(
    tube,
    turns,
    step,
    [from + CLOSE, to - CLOSE],
    tapes,
    (place, row) => {
      rows.push(lay === tube.at ? row : turns.map((turn) => lay(place, turn)));
    },
  );
  const close = (place: number): AutoMovieVector3Tuple =>
    V.scale(
      turns.reduce<AutoMovieVector3Tuple>(
        (sum, turn) => V.add(sum, lay(place, turn)),
        [0, 0, 0],
      ),
      1 / turns.length,
    );
  return { detail, rows, places, start: close(from), end: close(to) };
}

/** A round end is sketched up to this share of a bone before it closes in a point. */
const CLOSE: number = 0.004;
