import { humanSkinStepGlide } from "./humanSkinStepGlide";

/** A limb's step from 0 at -1 to 1 at 1, see {@link glide}. */
export function humanSkinStepSlide(x: number): number {
  return humanSkinStepGlide((x + 1) / 2);
}
