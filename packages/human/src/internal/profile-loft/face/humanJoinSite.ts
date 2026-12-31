import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { sampleSketchStation } from "../shared-topology/sampleSketchStation";
import type { IHumanJoinSite } from "./IHumanJoinSite";

/** Intersect in row coordinates. Only the emitted chart uses anatomical places. */
export function humanJoinSite(
  sketch: IHumanSkinSketch, point: AutoMovieVector3Tuple, row: number, share: number, right: boolean,
): IHumanJoinSite {
  const station = sketch.places ? sampleSketchStation(sketch.places, row) : row;
  return { point: right ? [-point[0], point[1], point[2]] : point, station, share };
}
