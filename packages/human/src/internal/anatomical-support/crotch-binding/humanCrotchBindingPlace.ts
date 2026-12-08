import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  IAutoMovieHumanBindingLimb,
  IAutoMovieHumanBindingPlane,
  IAutoMovieHumanCrotchBinding,
} from "@automovie/interface";

import { humanCrotchBindingRelease } from "./humanCrotchBindingRelease";

/**
 * Place a thigh limb's release below the crotch, from its hip's ramp and its
 * knee's.
 *
 * @param limb The upper leg limb; its `clear` plane is moved and widened.
 * @param crotch The crotch's height, metres; infinity places nothing.
 * @param ramp The hip ramp's half, metres, or undefined when it has none.
 */
export function humanCrotchBindingPlace(
  limb: IAutoMovieHumanBindingLimb,
  crotch: number,
  ramp: number | undefined,
): void {
  const clear: IAutoMovieHumanBindingPlane | null = limb.clear;
  if (clear === null || crotch === Infinity) return;
  const knee: IAutoMovieHumanBindingLimb | undefined = limb.kids.find(
    (k: IAutoMovieHumanBindingLimb): boolean => k.planes.length !== 0,
  );
  const moved: IAutoMovieHumanCrotchBinding.IRelease = humanCrotchBindingRelease(
    limb.from,
    clear.normal,
    crotch,
    AutoMovieEngineSolidVector.distance(limb.to, limb.from),
    knee === undefined ? 0 : knee.planes[0]!.half,
    ramp ?? clear.half,
    clear.half,
  );
  clear.at = moved.at;
  clear.half = moved.half;
}
