import { AutoMovieGeometrySubdivisionRingOperations } from "@automovie/geometry";
import type {
  IAutoMovieSubdivisionRing,
  IAutoMovieSubdivisionRingEigenbasis,
} from "@automovie/interface";

const prepareSubdivisionRingEigenbasis = AutoMovieGeometrySubdivisionRingOperations.prepareSubdivisionRingEigenbasis;

export function subdivisionRingEigenbasis(
  ring: IAutoMovieSubdivisionRing,
): IAutoMovieSubdivisionRingEigenbasis.IResult {
  return prepareSubdivisionRingEigenbasis(
    ring.sharpness,
    ring.diagonals.length / 3,
  )(ring);
}
