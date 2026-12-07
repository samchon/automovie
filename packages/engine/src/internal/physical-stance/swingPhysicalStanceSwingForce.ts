import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicalStanceSwing } from "../../physics/AutoMovieEnginePhysicalStanceSwing";

export function swingPhysicalStanceSwingForce(input: AutoMovieEnginePhysicalStanceSwing.ISwingForceInput): IAutoMovieVector3 {
  return {
    x: input.mass * input.acceleration.x,
    y: input.mass * (input.gravity + input.acceleration.y),
    z: input.mass * input.acceleration.z,
  };
}
