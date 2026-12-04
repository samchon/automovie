import type { IAutoMovieHumanGlutealFrame, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";
import { AutoMovieHumanTrunkFeatureFrame } from "../../../generation/AutoMovieHumanTrunkFeatureFrame";

import { TILT } from "./TILT";

export function create(
  input: IAutoMovieHumanGlutealFrame.IInput,
): IAutoMovieHumanTrunkFeatureFrame.IFrame {
  // The tangent turned a quarter back points backward and outward on the back wall.
  const nx: number = input.tangent[1];
  const nz: number = -input.tangent[0];

  return AutoMovieHumanTrunkFeatureFrame.create(input.apex, [
    nx * Math.cos(TILT),
    -Math.sin(TILT),
    nz * Math.cos(TILT),
  ]);
}
