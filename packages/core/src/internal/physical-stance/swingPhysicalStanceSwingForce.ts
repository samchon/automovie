import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCorePhysicalStanceSwing } from "../../physics/dynamics/AutoMovieCorePhysicalStanceSwing";

export function swingPhysicalStanceSwingForce(
  input: AutoMovieCorePhysicalStanceSwing.ISwingForceInput,
): IAutoMovieVector3 {
  return {
    x: input.mass * input.acceleration.x,
    y: input.mass * (input.gravity + input.acceleration.y),
    z: input.mass * input.acceleration.z,
  };
}
