import type {
  IAutoMovieEntry,
  IAutoMovieMotionWeaponPath,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanWeaponAxis } from "./IHumanWeaponAxis";
import { readHumanWeaponSample } from "./readHumanWeaponSample";

/*
 * Read several weapons' axes at one exact film second.
 * Parameter weapons: The consumer's ordered demand.
 * Parameter seconds: The film second.
 * Returns: One axis per weapon, keyed by the weapon.
 */
export function humanWeaponSampleSample(
  weapons: readonly IAutoMovieMotionWeaponPath[],
  seconds: number,
): ReadonlyMap<IAutoMovieMotionWeaponPath, IHumanWeaponAxis> {
  // The capsules of one chain read the chain's ends once for the second.
  const axes: Map<IAutoMovieMotionWeaponPath, IHumanWeaponAxis> = new Map();
  const posed: IAutoMovieEntry<IAutoMovieMotionWeaponPath.IChain["ends"], readonly IAutoMovieVector3[]>[] = [];
  for (const weapon of weapons) {
    const chain: IAutoMovieMotionWeaponPath.IChain | undefined = weapon.chain;
    if (chain === undefined) {
      axes.set(weapon, readHumanWeaponSample(weapon, seconds));
      continue;
    }
    let ends: readonly IAutoMovieVector3[] | undefined = posed.find((entry: IAutoMovieEntry<IAutoMovieMotionWeaponPath.IChain["ends"], readonly IAutoMovieVector3[]>): boolean => entry.key === chain.ends)?.value;
    if (ends === undefined) {
      ends = chain.ends(seconds);
      {
const at: number = posed.findIndex((entry: IAutoMovieEntry<IAutoMovieMotionWeaponPath.IChain["ends"], readonly IAutoMovieVector3[]>): boolean => entry.key === chain.ends);
const next: IAutoMovieEntry<IAutoMovieMotionWeaponPath.IChain["ends"], readonly IAutoMovieVector3[]> = { key: chain.ends, value: ends };
if (at < 0) posed.push(next);
else posed[at] = next;
}
    }
    axes.set(weapon, [ends[chain.index]!, ends[chain.index + 1]]);
  }
  return axes;
}
