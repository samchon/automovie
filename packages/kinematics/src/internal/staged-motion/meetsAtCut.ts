import type { IAutoMovieResolvedStatement } from "@automovie/interface";

/**
 * A collision may use the law that held on its incoming side. A law that
 * would first take effect at the cut never held, even for that collision.
 */
export function meetsAtCut(
  { cuts, from }: Pick<IAutoMovieResolvedStatement, "cuts" | "from">,
  seconds: Float64Array,
  second: number,
): boolean {
  for (const moment of cuts) {
    const cut = seconds[moment]!;
    if (cut < second || (cut === second && seconds[from]! >= second)) return false;
  }
  return true;
}
