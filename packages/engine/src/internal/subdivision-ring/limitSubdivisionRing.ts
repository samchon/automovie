import type {
  IAutoMovieLimitSubdivisionRing,
  IAutoMovieSubdivisionRing,
} from "@automovie/interface";

import { readSubdivisionRingLimit } from "./readSubdivisionRingLimit";
import { subdivisionRingEigenbasis } from "./subdivisionRingEigenbasis";

export function limitSubdivisionRing(
  ring: IAutoMovieSubdivisionRing,
  vertex: number,
): IAutoMovieLimitSubdivisionRing.IResult {
  return readSubdivisionRingLimit(ring, vertex, subdivisionRingEigenbasis);
}
