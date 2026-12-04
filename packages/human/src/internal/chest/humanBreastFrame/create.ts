import type { AutoMovieVector3Tuple, IAutoMovieHumanBreastFrame, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";
import { AutoMovieHumanTrunkFeatureFrame } from "../../../generation/AutoMovieHumanTrunkFeatureFrame";

import { TILT } from "./TILT";

export function create(
  input: IAutoMovieHumanBreastFrame.IInput,
): IAutoMovieHumanTrunkFeatureFrame.IFrame {
  // The wall's outward normal in the section plane is the tangent turned a
  // quarter back: (tz, -tx) points forward and outward on the front.
  const nx: number = input.tangent[1];
  const nz: number = -input.tangent[0];
  const axis: AutoMovieVector3Tuple = [
    nx * Math.cos(TILT),
    -Math.sin(TILT),
    nz * Math.cos(TILT),
  ];

  return AutoMovieHumanTrunkFeatureFrame.create(input.apex, axis);
}
