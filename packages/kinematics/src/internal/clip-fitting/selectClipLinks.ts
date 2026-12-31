import type { IClipLink } from "./IClipLink";

/** Source link indices and their translation components in the same packed order. */
export function selectClipLinks(links: readonly IClipLink[]) {
  const active: number[] = [];
  const places: number[] = [];
  for (let i = 0; i < links.length; ++i) {
    if (!links[i]!.used) continue;
    active.push(i);
    places.push(3 * i, 3 * i + 1, 3 * i + 2);
  }
  return { active, places };
}
