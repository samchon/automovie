import type { IAutoMovieSkinRig } from "@automovie/interface";

/**
 * Whether any rig couplings touching `leftId` or `rightId` are exact left/right mirrors
 * (checked by canonicalizing `left*` / `right*` names in serialized coupling definitions).
 */
export function hasMirroredCouplings(
  rig: IAutoMovieSkinRig,
  leftId: string,
  rightId: string,
): boolean {
  const couplings = rig.rig.couplings ?? [];
  if (couplings.length === 0) return true;
  const swapName = (text: string): string =>
    text.startsWith("left")
      ? `right${text.slice(4)}`
      : text.startsWith("right")
        ? `left${text.slice(5)}`
        : text;
  const canonical = (value: unknown, swap: boolean): unknown => {
    if (typeof value === "string") return swap ? swapName(value) : value;
    if (Array.isArray(value)) return value.map((item) => canonical(item, swap));
    if (value !== null && typeof value === "object") {
      const out: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value))
        out[key] = canonical(item, swap);
      return out;
    }
    return value;
  };
  const touches = (entry: unknown, id: string): boolean =>
    JSON.stringify(entry).includes(`"${id}"`);
  // Keep the code-unit order of the serialized definitions on both sides.
  const compare = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;
  const leftKeys: string[] = couplings
    .filter((entry) => touches(entry, leftId))
    .map((entry) => JSON.stringify(canonical(entry, true)))
    .sort(compare);
  const rightKeys: string[] = couplings
    .filter((entry) => touches(entry, rightId))
    .map((entry) => JSON.stringify(canonical(entry, false)))
    .sort(compare);
  if (leftKeys.length !== rightKeys.length) return false;
  for (let i: number = 0; i < leftKeys.length; ++i)
    if (leftKeys[i] !== rightKeys[i]) return false;
  return true;
}
