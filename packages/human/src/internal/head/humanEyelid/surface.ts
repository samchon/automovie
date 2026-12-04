import type { AutoMovieVector3Tuple, IAutoMovieHumanEyelid } from "@automovie/interface";
import { AutoMovieHumanEyeGlobe } from "../../../generation/AutoMovieHumanEyeGlobe";

import { sub } from "./sub";
import { dot } from "./dot";

export function surface(
  globe: IAutoMovieHumanEyelid.IGlobe,
  p: Readonly<AutoMovieVector3Tuple>,
): number | null {
  const d: AutoMovieVector3Tuple = sub(p, globe.centre);
  return AutoMovieHumanEyeGlobe.anterior(
    Math.hypot(dot(d, globe.lateral), dot(d, globe.up)),
  );
}
