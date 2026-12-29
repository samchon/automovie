import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieFormationLodInput,
  IAutoMovieFormationLodSelection,
} from "@automovie/interface";

export function selectFormationLod<
  Lod extends Pick<IAutoMovieCompiledFormationLod, "tier" | "minimumPixels" | "deadband">,
>(
  input: IAutoMovieFormationLodInput<Lod>,
): IAutoMovieFormationLodSelection<Lod> {
  const { lod: levels, projectedPixels, previous } = input;
  if (levels.length === 0)
    throw new Error("A compiled formation requires at least one level of detail.");
  if (levels.length === 1) return { lod: levels[0]! };
  const reached: number = levels.findIndex(
    ({ minimumPixels }): boolean => projectedPixels >= minimumPixels,
  );
  const desired: number = reached < 0 ? levels.length - 1 : reached;
  if (previous === null || previous === undefined)
    return { lod: levels[desired]! };
  const last: number = levels.findIndex(
    ({ tier }): boolean => tier === previous,
  );
  if (last >= 0 && last !== desired) {
    // The finer of the two owns the boundary between them.
    const coarser: boolean = desired > last;
    const { minimumPixels, deadband } = levels[coarser ? last : desired]!;
    if (coarser
      ? projectedPixels >= minimumPixels * (1 - deadband)
      : projectedPixels < minimumPixels * (1 + deadband))
      return { lod: levels[last]! };
  }
  return { lod: levels[desired]! };
}
