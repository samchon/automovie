import {
  AutoMovieGeometrySolidVector,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanBandFindings } from "./IHumanBandFindings";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { fitHumanBandSections } from "./fitHumanBandSections";
import { humanSectionPlaces } from "./humanSectionPlaces";
import { placeHumanSketches } from "./placeHumanSketches";

/**
 * Draw a tube whose ends are free or lie inside another part.
 *
 * @param turns Directions of the points of each sketch, in degrees.
 * @param lay Shape the skin before spacing its sections, including a buried root or nail bed.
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
  findings?: IHumanBandFindings,
  accuracyMm?: number,
): AutoMovieGeometryLoftAssembly.ISketch {
  const { from, to } = tube.reach;
  const rows: AutoMovieVector3Tuple[][] = [];
  const at: IHumanLimbTube["at"] = lay === tube.at
    ? tube.at : (place, turn) => lay(place, turn, tube.at(place, turn));
  const places: number[] = placeHumanSketches.across(
    { reach: tube.reach, at },
    turns,
    step,
    [from + CLOSE, to - CLOSE],
    humanSectionPlaces(tube.reach, tapes),
    (_, row) => rows.push(row),
    stride,
  );
  fitHumanBandSections(tube.reach.band, places, rows, (place, i) => at(place, turns[i]!), findings, accuracyMm);
  return finish(tube, turns, detail, lay, places, rows);
}

export namespace drawHumanTube {
  /** Space the courses on the carrier. A shared web replaces the buried cap. */
  export function courses(
    tube: Pick<IHumanLimbTube, "reach" | "at">, turns: readonly number[], step: number, detail: number,
    lay: NonNullable<Parameters<typeof drawHumanTube>[4]> = tube.at, tapes: readonly number[] = [],
  ): AutoMovieGeometryLoftAssembly.ISketch {
    const { from, to } = tube.reach;
    const rows: AutoMovieVector3Tuple[][] = [];
    const places = placeHumanSketches.across(tube, turns, step, [from + CLOSE, to - CLOSE], tapes,
      (place, row) => rows.push(lay === tube.at ? row : turns.map((turn, i) => lay(place, turn, row[i]!))), true);
    return finish(tube, turns, detail, lay, places, rows);
  }
}

function finish(
  tube: Pick<IHumanLimbTube, "reach" | "at">, turns: readonly number[], detail: number,
  lay: NonNullable<Parameters<typeof drawHumanTube>[4]>, places: number[], rows: AutoMovieVector3Tuple[][],
): AutoMovieGeometryLoftAssembly.ISketch {
  const { from, to } = tube.reach;
  const close = (place: number): AutoMovieVector3Tuple =>
    AutoMovieGeometrySolidVector.scale(
      turns.reduce<AutoMovieVector3Tuple>(
        (sum, turn) => {
          const bare = tube.at(place, turn);
          return AutoMovieGeometrySolidVector.add(sum, lay === tube.at ? bare : lay(place, turn, bare));
        },
        [0, 0, 0],
      ),
      1 / turns.length,
    );
  return { detail, rows, places, start: close(from), end: close(to) };
}

/** A round end is sketched up to this share of a bone before it closes in a point. */
const CLOSE: number = 0.004;
