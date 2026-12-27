import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { findHumanLevel } from "./findHumanLevel";

/**
 * Height of the natural waist on a drawn trunk, in millimetres.
 *
 * It lies between the crest of the hip bone and the lowest rib. Above that, the ribs of a person with a full belly are narrower than the
 * waist. A trunk whose least girth is at one of these ends has no indentation, and its waist is the middle between both. Whose waist is
 * stated no less than the ribs under the breast, to within what a tape tells, has no clear indentation: the least section lies anywhere
 * up to the ribs. The survey then takes a level between bones, so its tapes are read at the stated height.
 *
 * @param girth Tape round the trunk at a height.
 * @param crest Height of the crest of the hip bone.
 * @param rib Height of the lowest rib.
 * @param ground Height of the ground, from which the stated height counts.
 * @returns With the height, whether the skin itself marks it.
 */
export function findHumanWaistLevel(
  girth: (height: number) => number, crest: number, rib: number,
  stated: Pick<IAutoMovieHumanBodyMeasures, "underbustCircumference" | "waistCircumference" | "waistHeight">, ground: number,
): { readonly height: number; readonly marked: boolean } {
  const marked: boolean = stated.underbustCircumference - stated.waistCircumference > Math.max(2, 0.005 * stated.waistCircumference);
  const narrowest: number = marked ? findHumanLevel(crest, rib, (height) => -girth(height)) : ground + stated.waistHeight;
  return { height: Math.min(narrowest - crest, rib - narrowest) < 1e-6 ? (crest + rib) / 2 : narrowest, marked };
}
