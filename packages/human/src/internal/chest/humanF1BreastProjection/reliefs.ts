import type { AutoMovieVector3Tuple, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import type { IPrepared } from "./IPrepared";

export function reliefs(
  prepared: IPrepared,
  lambda: number,
  axis: AutoMovieVector3Tuple,
): IAutoMovieLoftRelief[] {
  if (lambda === 1) return [];
  const a: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(axis);
  return prepared.nets.map(
    (net: IAutoMovieLoftRelief, k: number): IAutoMovieLoftRelief => ({
      ...net,
      axis: k === 0 ? [a[0], a[1], a[2]] : [a[0], a[1], -a[2]],
      heights: net.heights.map((h: number): number => h * (lambda - 1)),
    }),
  );
}
