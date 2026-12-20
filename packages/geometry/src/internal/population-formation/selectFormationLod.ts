import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieFormationLodInput,
  IAutoMovieFormationLodSelection,
} from "@automovie/interface";

export function selectFormationLod<
  Lod extends Pick<IAutoMovieCompiledFormationLod, "tier" | "maxDistance">,
>(
  input: IAutoMovieFormationLodInput<Lod>,
): IAutoMovieFormationLodSelection<Lod> {
  const lods: readonly Lod[] = input.lod;
  const count: number = lods.length;
  if (count === 0)
    throw new Error("A compiled formation requires at least one LOD tier.");
  const projectedPixels: number = Math.max(1, input.projectedPixels);
  const effectiveDistance: number = input.distance * (24 / projectedPixels);
  let matchedIndex: number = -1;
  for (let i: number = 0; i < count; i++) {
    const maxDistance: number | null = lods[i]!.maxDistance;
    if (maxDistance === null || effectiveDistance <= maxDistance) {
      matchedIndex = i;
      break;
    }
  }
  const desiredIndex: number = matchedIndex < 0 ? count - 1 : matchedIndex;
  let previousIndex: number = -1;
  const previous = input.previous;
  if (previous !== undefined && previous !== null) {
    for (let i: number = 0; i < count; i++) {
      if (lods[i]!.tier === previous) {
        previousIndex = i;
        break;
      }
    }
  }
  if (previousIndex < 0 || previousIndex === desiredIndex)
    return { lod: lods[desiredIndex]!, effectiveDistance };
  const hysteresis: number = input.hysteresis ?? 0.1;
  if (desiredIndex > previousIndex) {
    const boundary: number = lods[previousIndex]!.maxDistance!;
    if (effectiveDistance <= boundary * (1 + hysteresis))
      return { lod: lods[previousIndex]!, effectiveDistance };
  } else {
    const boundary: number = lods[desiredIndex]!.maxDistance!;
    if (effectiveDistance >= boundary * (1 - hysteresis))
      return { lod: lods[previousIndex]!, effectiveDistance };
  }
  return { lod: lods[desiredIndex]!, effectiveDistance };
}
