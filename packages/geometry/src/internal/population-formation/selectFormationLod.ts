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
  // The last tier is the fallback even when its own threshold is missed.
  let desired: number = 0;
  let high: number = levels.length - 1;
  while (desired < high) {
    const mid: number = desired + Math.floor((high - desired) / 2);
    if (projectedPixels >= levels[mid]!.minimumPixels) high = mid;
    else desired = mid + 1;
  }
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
