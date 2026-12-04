import type { AutoMovieVector3Tuple, IAutoMovieHumanEyeSeat, IAutoMovieHumanEyelid, IAutoMovieHumanLoftAperture } from "@automovie/interface";
import { AutoMovieHumanEyeGlobe } from "../../../generation/AutoMovieHumanEyeGlobe";

import { add } from "./add";
import { sub } from "./sub";
import { scale } from "./scale";
import { cross } from "./cross";
import { normalize } from "./normalize";

export function seat(
  aperture: IAutoMovieHumanLoftAperture,
  eye: IAutoMovieHumanEyeSeat,
): IAutoMovieHumanEyelid.IGlobe {
  const forward: AutoMovieVector3Tuple = normalize(aperture.forward);
  const up: AutoMovieVector3Tuple = normalize(
    sub([0, 1, 0], scale(forward, forward[1])),
  );
  const shift: number = AutoMovieHumanEyeGlobe.seat(eye.radius);
  return {
    centre: add(eye.centre, scale(forward, shift)),
    forward,
    up,
    lateral: cross(forward, up),
  };
}
