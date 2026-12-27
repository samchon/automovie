import type { IHumanSkinNode } from "../../internal/profile-loft/IHumanSkinNode";
import { keepHumanSkinParts } from "../../internal/profile-loft/keepHumanSkinParts";

/**
 * Keep the selected solids in their original join and cut order.
 *
 * Removing the material of a cut removes its cutters too. A lone survivor
 * of a join has no seam and no longer needs the missing part's blend width.
 */
export function selectHumanShape(
  assembly: IHumanSkinNode,
  names: ReadonlySet<string> | readonly string[],
): IHumanSkinNode {
  const drawn: Set<string> = new Set();
  for (const name of names) {
    if (drawn.has(name)) throw new RangeError(`Duplicate part: ${name}`);
    drawn.add(name);
  }
  const selected: IHumanSkinNode | null = keepHumanSkinParts(assembly, drawn);
  if (selected === null)
    throw new RangeError(`No material remains for ${[...names].join(", ")}.`);
  return selected;
}
