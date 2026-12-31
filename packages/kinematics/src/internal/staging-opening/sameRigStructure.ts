import type { IAutoMovieResolvedRig, IAutoMovieRig } from "@automovie/interface";

import { sameInput } from "../span-recalling/sameInput";

/** A different drawing radius or selection of following links preserves the original rig. */
export function sameRigStructure(
  before: IAutoMovieResolvedRig,
  after: IAutoMovieResolvedRig,
): boolean {
  if (before === after) return true;
  if (before.digest === after.digest) return sameInput(before, after, "rig");
  const prior: string = before.structure ?? before.whole?.digest ?? before.digest;
  const current: string = after.structure ?? after.whole?.digest ?? after.digest;
  if (prior === "" || prior !== current) return false;
  // Removing pure followers moves their declarations to the end of the
  // whole rig. Adoption maps these three lists by name before use.
  const reordered: boolean = before.whole !== undefined || after.whole !== undefined;
  return sameInput(physical(before), physical(after), "rig");

  function ordered<T extends { readonly id: string }>(rows: readonly T[]): readonly T[] {
    return reordered
      ? [...rows].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
      : rows;
  }

  function physical(one: IAutoMovieResolvedRig): IAutoMovieRig {
    const { links, joints, couplings, ...rest } = (one.whole ?? one).rig;
    return {
      ...rest,
      links: ordered(links.map(({ drawn: _drawn, ...link }) => link)),
      joints: ordered(joints ?? []),
      couplings: ordered(couplings ?? []),
    };
  }
}
