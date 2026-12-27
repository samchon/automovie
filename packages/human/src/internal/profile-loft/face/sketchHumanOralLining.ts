import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

import { sketchHumanMouthSac } from "../../head/mouth-construction/sketchHumanMouthSac";
import { humanMouthAccuracy } from "../../head/mouth/humanMouthAccuracy";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";

/** Turn the oral lining from forward, up and right into the shared skin frame. */
export function sketchHumanOralLining(
  mouth: IAutoMovieHumanOralAnatomy,
  accuracy: number,
): IHumanSkinSketch {
  const { rows, start, end, ...rest } = sketchHumanMouthSac(
    mouth,
    humanMouthAccuracy(accuracy),
  );
  const move = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
    -z,
    y,
    x,
  ];
  return {
    ...rest,
    rows: rows.map((row: typeof rows[number]): AutoMovieVector3Tuple[] =>
      row.map(move),
    ),
    ...(start && { start: move(start) }),
    ...(end && { end: move(end) }),
  };
}
