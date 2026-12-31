import type { ISkinMiss } from "./ISkinMiss";

/**
 * Add to a miss how far a vertex or a unit normal stays short of what one more step asked of it.
 * Each step asks for itself, so the greatest distance stays. A distance of zero adds nothing.
 */
export function withSkinMiss(
  missed: ISkinMiss | undefined,
  { short = 0, dulled = 0 }: { readonly short?: number | undefined; readonly dulled?: number | undefined },
): ISkinMiss | undefined {
  if (short <= 0 && dulled <= 0) return missed;
  return {
    ...(missed ?? { load: 0, stretched: false, leaned: false, flat: 0 }),
    ...(short > 0 && { short: Math.max(short, missed?.short ?? 0) }),
    ...(dulled > 0 && { dulled: Math.max(dulled, missed?.dulled ?? 0) }),
  };
}
