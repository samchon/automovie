import { prepareSubdivisionRingEigenbasis } from "./prepareSubdivisionRingEigenbasis";
import type {
  IAutoMovieSubdivisionRing,
  IAutoMovieSubdivisionRingEigenbasis,
} from "@automovie/interface";

export function subdivisionRingEigenbasis(
  ring: IAutoMovieSubdivisionRing,
): IAutoMovieSubdivisionRingEigenbasis.IResult {
  return prepareSubdivisionRingEigenbasis(
    ring.sharpness,
    ring.diagonals.length / 3,
  )(ring);
}
