import type { IAutoMovieVector3 } from "@automovie/interface";

import type { DigitAngles } from "./DigitAngles";

/** Clinical angles as a key's vector: flexion, abduction and twist. */
export function vector(angles: DigitAngles): IAutoMovieVector3 {
  return { x: angles[0], y: angles[1], z: angles[2] };
}
