import type { IClipLink } from "./IClipLink";
import type { IClipTouch } from "./IClipTouch";

/**
 * The links of the recording under their numbers, of which only those are used that carry a touch or what bears it.
 *
 * A touch is seen at many seconds between the samples, and no other link changes what is seen.
 */
export function listTouchLinks(
  links: readonly IClipLink[],
  { point, support }: Pick<IClipTouch, "point" | "support">,
): readonly IClipLink[] {
  const carrying: Set<number> = new Set();
  for (const spot of [point, support])
    for (let link: number = spot.link; link >= 0; link = links[link]!.parent)
      carrying.add(link);
  return links.map((link, index) => (carrying.has(index)
    ? link
    : { ...link, used: false }));
}
