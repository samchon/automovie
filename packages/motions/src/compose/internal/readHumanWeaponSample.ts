import type { IAutoMovieMotionWeaponPath, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanWeaponAxis } from "./IHumanWeaponAxis";

/*
 * A plan weapon's axis read at a film second: its centre and its capsule's
 * other end. The capsules a chain builds (`humanWeaponCapsules`) declare
 * their chain (`IAutoMovieMotionWeaponPath.chain`), so the two ends of one
 * capsule, and the shared ends of neighbouring capsules read together, come
 * from one posing of the trajectory within one sample.
 */
/*
 * Read one weapon's axis at an exact film second.
 * Parameter weapon: The plan weapon.
 * Parameter seconds: The film second.
 * Returns: Its world-metre centre and, for a capsule, its other end.
 */
export function readHumanWeaponSample(
  weapon: IAutoMovieMotionWeaponPath,
  seconds: number,
): IHumanWeaponAxis {
  const chain: IAutoMovieMotionWeaponPath.IChain | undefined = weapon.chain;
  if (chain === undefined)
    return [weapon.path(seconds), weapon.tail?.(seconds)];
  const ends: readonly IAutoMovieVector3[] = chain.ends(seconds);
  return [ends[chain.index]!, ends[chain.index + 1]];
}
