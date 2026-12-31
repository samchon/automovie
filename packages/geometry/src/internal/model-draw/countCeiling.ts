import type { IAutoMovieCountedGroup } from "@automovie/interface";

/** Reserve the other sequence's stations, or just its minimum if its own count is invalid. */
export function countCeiling(
  { least, most = 0xffff_ffff, budget, multipleOf }: IAutoMovieCountedGroup.ICount,
): number | undefined {
  if (!Number.isSafeInteger(least) || least < 0 || !Number.isSafeInteger(most) ||
      most < least || most > 0xffff_ffff) return undefined;
  if (budget) {
    const { total, peer } = budget;
    if (!Number.isSafeInteger(total) || !Number.isSafeInteger(peer.least) ||
        peer.least < 0 || total - least < peer.least) return undefined;
    const reserve: number = Number.isSafeInteger(peer.value) && peer.value >= peer.least && peer.value <= total - least
      ? peer.value : peer.least;
    most = Math.min(most, total - reserve);
  }
  if (multipleOf !== undefined && (!Number.isSafeInteger(multipleOf) ||
      multipleOf < 1 || most - most % multipleOf < least)) return undefined;
  return most;
}
