import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";

/** Mix the laid colour over one pigment at a station from root to tip. */
export function layHumanHairDye(
  own: AutoMovieVector3Tuple,
  dye: IHumanHairBlend["dye"],
  along: number,
): AutoMovieVector3Tuple {
  if (dye === null) return own;
  const { colour, strength, from, to }: NonNullable<IHumanHairBlend["dye"]> = dye;
  const laid: number = strength * (from <= 0 ? 1 : AutoMovieGeometryUnitStepOperations.smoothstepBetween(from - EDGE, from + EDGE, along)) *
    (to >= 1 ? 1 : 1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(to - EDGE, to + EDGE, along));
  return [0, 1, 2].map(
    (c: number): number => own[c]! + laid * (colour[c]! - own[c]!),
  ) as AutoMovieVector3Tuple;
}

/** ESTIMATE: half of the way over which a dye fades out, a share of the hair. */
const EDGE: number = 0.04;
