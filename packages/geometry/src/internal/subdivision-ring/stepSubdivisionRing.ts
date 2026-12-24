import type { IAutoMovieSubdivisionRing } from "@automovie/interface";

import { decaySubdivisionSharpness } from "../subdivision-refinement/decaySubdivisionSharpness";
import { prepareSubdivisionRingStep } from "./prepareSubdivisionRingStep";

/**
 * Refine the centre of an admitted quad one-ring and its neighbours.
 *
 * Centre, ordered edge neighbours and diagonal points retain their ring
 * layout. Each child diagonal averages the corresponding parent quad. The
 * edges and centre follow the Catmull-Clark sharpness rules, and the returned
 * edge sharpness values decay for the next step.
 */
export function stepSubdivisionRing(
  ring: IAutoMovieSubdivisionRing,
): IAutoMovieSubdivisionRing {
  const faceCount: number = ring.diagonals.length / 3;
  return {
    ...prepareSubdivisionRingStep(ring.sharpness, faceCount)(ring),
    sharpness: ring.sharpness.map(decaySubdivisionSharpness),
  };
}
