import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanWeaponChain } from "./IHumanWeaponChain";

/*
 * The axis of one capsule of a chain.
 * Parameter chain: The capsules.
 * Parameter id: The capsule's id.
 * Parameter seconds: Film seconds.
 * Returns: Its two axis ends, world metres.
 * When the chain has no such capsule.
 */
export function humanWeaponAxis(
  chain: Pick<IHumanWeaponChain, "ids" | "ends">,
  id: string,
  seconds: number,
): readonly [IAutoMovieVector3, IAutoMovieVector3] {
  const i: number = chain.ids.indexOf(id);
  if (i < 0) throw new Error(`A weapon chain has no capsule "${id}"`);
  const ends: readonly IAutoMovieVector3[] = chain.ends(seconds);
  return [ends[i]!, ends[i + 1]!];
}
