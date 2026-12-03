import type {
  IAutoMovieMotionWeaponPath,
  IAutoMovieVector3,
} from "@automovie/interface";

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
 * Returns: Its world-metre centre and, for a capsule, its other end, at a film
 * second.
 */
export function prepareHumanWeaponSample(
  weapon: IAutoMovieMotionWeaponPath,
): (t: number) => IHumanWeaponAxis {
  const chain: IAutoMovieMotionWeaponPath.IChain | undefined = weapon.chain;
  if (chain === undefined)
    return (t: number): IHumanWeaponAxis => [weapon.path(t), weapon.tail?.(t)];
  const first: number = chain.index;
  const second: number = chain.index + 1;
  return (t: number): IHumanWeaponAxis => {
    const ends: readonly IAutoMovieVector3[] = chain.ends(t);
    return [ends[first]!, ends[second]];
  };
}
