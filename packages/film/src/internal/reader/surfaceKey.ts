import type { AutoMovieCompilerSide } from "@automovie/interface";

export function surfaceKey(
  keys: readonly { readonly time: number }[], second: number, side?: AutoMovieCompilerSide,
): number {
  let lo: number = 0;
  let hi: number = keys.length;
  while (lo + 1 < hi) {
    const mid: number = Math.floor((lo + hi) / 2);
    if (side === "left" ? keys[mid]!.time < second : keys[mid]!.time <= second)
      lo = mid;
    else hi = mid;
  }
  return lo;
}
