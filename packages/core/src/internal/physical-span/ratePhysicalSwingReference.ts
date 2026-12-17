import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCorePhysicalSwingReference } from "../../physics/dynamics/AutoMovieCorePhysicalSwingReference";
import { PHYSICAL_STANCE_BALANCE_FADE } from "../physical-stance/PHYSICAL_STANCE_BALANCE_FADE";
import { add, scale } from "../vectors/vector3";

export function ratePhysicalSwingReference(
  input: AutoMovieCorePhysicalSwingReference.IRateInput,
): IAutoMovieVector3 {
  const share: number = Math.max(
    0,
    Math.min(1, input.time / PHYSICAL_STANCE_BALANCE_FADE),
  );
  return add(scale(input.actual, 1 - share), scale(input.path, share));
}
