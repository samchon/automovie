import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanWeaponChain } from "./IHumanWeaponChain";

/*
 * The axis of one capsule of a chain.
 * Parameter chain: The capsules.
 * Parameter id: The capsule's id.
 * Returns: Its two axis ends at a film second, world metres.
 * When the chain has no such capsule.
 */
export function prepareHumanWeaponAxis(
  chain: Pick<IHumanWeaponChain, "ids" | "ends">,
  id: string,
): (t: number) => readonly [IAutoMovieVector3, IAutoMovieVector3] {
  const i: number = chain.ids.indexOf(id);
  if (i < 0)
    return (): never => {
      throw new Error(`A weapon chain has no capsule "${id}"`);
    };
  const after: number = i + 1;
  return (t: number): readonly [IAutoMovieVector3, IAutoMovieVector3] => {
    const ends: readonly IAutoMovieVector3[] = chain.ends(t);
    return [ends[i]!, ends[after]!];
  };
}
