import type { IHumanMuscleBelly } from "./IHumanMuscleBelly";
import { readHumanBellySection } from "./readHumanBellySection";

/**
 * How much farther a belly reaches at a place along its segment when it
 * contracts with full effort, in metres.
 *
 * A muscle keeps its volume, so a belly that is shorter by `contraction` is
 * thicker by `sqrt(1 / (1 - contraction))` over its whole length. Its tendon
 * takes up the length it gives away. The lift is therefore a fixed share of the
 * belly's own radius, and it runs out into the tendon as the belly does.
 *
 * A belly held at both ends would have to stretch towards them. It would then
 * thin the limb above and below a narrow ring about its middle.
 *
 * @param extent Half extents of the limb at the place, outward and forward, in
 *   metres.
 * @param at The place or its section when the shape of the belly was already read there.
 * @param thickening Increase in radius per unit of radius at full effort, shared across one belly.
 * @returns The lift, 0 beyond the belly's ends.
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the radius of a slice that
 *   keeps its volume. It shortens the middle of the belly alone and holds both ends
 */
export function liftHumanMuscleBelly(
  belly: Pick<IHumanMuscleBelly, "sections" | "contraction">,
  extent: readonly [out: number, front: number],
  at: number | IHumanMuscleBelly.ISection,
  thickening?: number,
): number {
  if (typeof at === "number" && (at < belly.sections[0]!.at || at > belly.sections.at(-1)!.at)) return 0;
  const share = thickening ?? (1 / Math.sqrt(1 - belly.contraction) - 1);
  if (share === 0) return 0;
  const { width, depth } = typeof at === "number" ? readHumanBellySection(belly.sections, at) : at;
  const radius: number = Math.sqrt(extent[0] * extent[1] * width * depth);
  return radius * share;
}
