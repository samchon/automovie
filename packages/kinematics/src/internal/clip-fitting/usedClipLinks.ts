import type { IClipLink } from "./IClipLink";

/** Pack only the mapped source trees. Keep the full list for omission findings. */
export function usedClipLinks(links: readonly IClipLink[]): readonly IClipLink[] {
  if (links.every(({ used }) => used)) return links;
  const packed: IClipLink[] = [];
  const indices = new Int32Array(links.length);
  for (const [index, link] of links.entries()) {
    if (!link.used) continue;
    // The source map was closed over parents in recording order by prepareClipLinks.
    const parent = link.parent < 0 ? -1 : indices[link.parent]!;
    indices[index] = packed.length;
    packed.push(parent === link.parent ? link : { ...link, parent });
  }
  return packed;
}
