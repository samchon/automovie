import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** A different drawing radius or selection of following links preserves the original rig. */
export function sameRigStructure(
  before: IAutoMovieResolvedRig,
  after: IAutoMovieResolvedRig,
): boolean {
  return before.digest === after.digest ||
    (before.structure ?? before.whole?.digest ?? before.digest) ===
      (after.structure ?? after.whole?.digest ?? after.digest);
}
