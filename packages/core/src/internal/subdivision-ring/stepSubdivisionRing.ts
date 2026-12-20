import {
  AutoMovieGeometrySubdivisionRefinementOperations,
  AutoMovieGeometrySubdivisionRingOperations,
} from "@automovie/geometry";
import type { IAutoMovieSubdivisionRing } from "@automovie/interface";

const decaySubdivisionSharpness = AutoMovieGeometrySubdivisionRefinementOperations.decaySubdivisionSharpness;
const prepareSubdivisionRingStep = AutoMovieGeometrySubdivisionRingOperations.prepareSubdivisionRingStep;

export function stepSubdivisionRing(
  ring: IAutoMovieSubdivisionRing,
): IAutoMovieSubdivisionRing {
  const faceCount: number = ring.diagonals.length / 3;
  return {
    ...prepareSubdivisionRingStep(ring.sharpness, faceCount)(ring),
    sharpness: ring.sharpness.map(decaySubdivisionSharpness),
  };
}
