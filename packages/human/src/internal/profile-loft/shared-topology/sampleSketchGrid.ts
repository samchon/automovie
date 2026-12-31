import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { sampleSketchInto } from "./sampleSketchInto";

const SCRATCH3: Float64Array = new Float64Array(3);

/** Convenience tuple wrapper around `sampleSketchInto`. */
export function sampleSketchGrid(
  sketch: IHumanSkinSketch,
  rowF: number,
  colF: number,
  mirrorX: boolean = false,
): AutoMovieVector3Tuple {
  sampleSketchInto(sketch, rowF, colF, mirrorX, SCRATCH3, 0);
  return [SCRATCH3[0]!, SCRATCH3[1]!, SCRATCH3[2]!];
}
