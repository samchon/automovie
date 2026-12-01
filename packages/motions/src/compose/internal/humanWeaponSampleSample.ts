import type {
  IAutoMovieMotionWeaponPath,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanWeaponAxis } from "./IHumanWeaponAxis";
import { readHumanWeaponSample } from "./readHumanWeaponSample";

/*
 * Read several weapons' axes at one exact film second.
 * Parameter weapons: The consumer's ordered demand.
 * Parameter seconds: The film second.
 * Returns: One axis per weapon, in the weapons' order.
 */
export function humanWeaponSampleSample(
  weapons: readonly IAutoMovieMotionWeaponPath[],
  seconds: number,
): readonly IHumanWeaponAxis[] {
  return weapons.map((weapon: IAutoMovieMotionWeaponPath): IHumanWeaponAxis => {
    const chain: IAutoMovieMotionWeaponPath.IChain | undefined = weapon.chain;
    if (chain === undefined) return readHumanWeaponSample(weapon, seconds);
    const ends: readonly IAutoMovieVector3[] = chain.ends(seconds);
    return [ends[chain.index]!, ends[chain.index + 1]];
  });
}
