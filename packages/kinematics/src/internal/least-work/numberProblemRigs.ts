import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { sameInput } from "../span-recalling/sameInput";

/** Assign local numbers to complete rigs read by the current set of span problems. */
export function numberProblemRigs(): (rig: IAutoMovieResolvedRig) => number {
  const numbers: Map<IAutoMovieResolvedRig, number> = new Map();
  const groups: Map<string, IAutoMovieResolvedRig[]> = new Map();
  return (rig) => {
    const known: number | undefined = numbers.get(rig);
    if (known !== undefined) return known;
    let group: IAutoMovieResolvedRig[] | undefined = groups.get(rig.digest);
    if (!group) groups.set(rig.digest, group = []);
    const same: IAutoMovieResolvedRig | undefined = group.find((other) => sameInput(rig, other));
    const number: number = same === undefined ? numbers.size : numbers.get(same)!;
    if (same === undefined) group.push(rig);
    numbers.set(rig, number);
    return number;
  };
}
