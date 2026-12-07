import type { IAutoMovieSubdivisionRing } from "@automovie/interface";

import { decaySubdivisionSharpness } from "../subdivision-refinement/decaySubdivisionSharpness";
import { prepareSubdivisionRingStep } from "./prepareSubdivisionRingStep";

export function stepSubdivisionRing(
  ring: IAutoMovieSubdivisionRing,
): IAutoMovieSubdivisionRing {
  const faceCount: number = ring.diagonals.length / 3;
  return {
    ...prepareSubdivisionRingStep(ring.sharpness, faceCount)(ring),
    sharpness: ring.sharpness.map(decaySubdivisionSharpness),
  };
}
