import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

import { SAMPLES } from "./SAMPLES";

export function contactAt(
  mouth: IAutoMovieHumanOralAnatomy,
  z: number,
): number {
  const u: number = Math.min(1, Math.abs(z) / mouth.width) * SAMPLES;
  const i: number = Math.min(SAMPLES - 1, Math.floor(u));
  const f: number = u - i;
  return mouth.contact[i]! * (1 - f) + mouth.contact[i + 1]! * f;
}
