import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

import { HUMAN_MOUTH_SAMPLES } from "./HUMAN_MOUTH_SAMPLES";

/** Height of the contact line at a lateral place, flat beyond the cheilia. */
export function humanMouthContactAt(
  mouth: IAutoMovieHumanOralAnatomy,
  z: number,
): number {
  const u: number = Math.min(1, Math.abs(z) / mouth.width) *
    HUMAN_MOUTH_SAMPLES;
  const i: number = Math.min(HUMAN_MOUTH_SAMPLES - 1, Math.floor(u));
  const f: number = u - i;
  return mouth.contact[i]! * (1 - f) + mouth.contact[i + 1]! * f;
}
