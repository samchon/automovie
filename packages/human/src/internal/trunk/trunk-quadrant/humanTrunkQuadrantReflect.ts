import type {
  IAutoMovieArcLengthJet,
  IAutoMovieHumanSeam,
} from "@automovie/interface";

import { humanSeamReflect } from "../../seam/seam/humanSeamReflect";

/**
 * A section jet of the canonical left side reflected onto the right (rule
 * J6): z negated and the direction of travel reversed, so the right half
 * keeps the ring's outward orientation.
 *
 * @param jet A left guide's jet.
 * @returns The right guide's jet.
 */
export function humanTrunkQuadrantReflect(
  jet: IAutoMovieArcLengthJet,
): IAutoMovieArcLengthJet {
  const mirrored: IAutoMovieHumanSeam.ISurfaceJet =
    humanSeamReflect(
      {
        point: jet.point,
        along: jet.tangent,
        alongSecond: jet.curvature,
        across: [0, 0],
        acrossSecond: [0, 0],
        twist: [0, 0],
      },
      1,
    );

  return {
    point: mirrored.point,
    tangent: mirrored.along,
    curvature: mirrored.alongSecond,
  };
}
