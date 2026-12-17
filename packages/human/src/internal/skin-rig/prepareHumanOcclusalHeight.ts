import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

import { HUMAN_MOUTH_SAMPLES } from "../head/mouth/HUMAN_MOUTH_SAMPLES";

/**
 * Carry the sampled contact line back along the vestibular cant. The
 * height at anterior coordinate x and absolute lateral distance z (all mm)
 * separates the two jaws independently of gum or tooth attachment.
 */
export function prepareHumanOcclusalHeight(
  mouth: IAutoMovieHumanOralAnatomy,
  contact: Float64Array = Float64Array.from(mouth.contact),
): (x: number, z: number) => number {
  const width: number = mouth.width;
  const cant: number = mouth.cant;
  const { x: front, sweep, width: span }: IAutoMovieHumanOralAnatomy["vestibule"] =
    mouth.vestibule;
  return (x: number, z: number): number => {
    const u: number = Math.min(1, z / width) * HUMAN_MOUTH_SAMPLES;
    const ci: number = Math.min(HUMAN_MOUTH_SAMPLES - 1, Math.floor(u));
    const cf: number = u - ci;
    const contactY: number = contact[ci]! * (1 - cf) + contact[ci + 1]! * cf;
    const q: number = Math.min(1, z / span);
    const wallX: number = front - sweep * q * q;
    return contactY + cant * Math.max(0, wallX - x);
  };
}
