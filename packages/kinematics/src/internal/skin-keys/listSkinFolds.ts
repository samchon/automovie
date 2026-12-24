import type { IAutoMovieMesh } from "@automovie/interface";

import type { ISkinFold } from "./ISkinFold";
import type { ISkinReaches } from "./ISkinReaches";

/**
 * List what the surface of a skin follows: the two sides of every contact that is
 * resolved, and with correctives or strain each joint between the links of the
 * skin.
 *
 * Both links of a contact are seen from each other, because the further point
 * decides how fast they close.
 *
 * @param reaches The levers of the skin, as `measureSkinReaches` gives them.
 * @param linkOf Number of the link that carries what follows a link of the model.
 * @param parentOf Number of the link above a link, -1 above the root.
 */
export function listSkinFolds(
  { skin, contact }: Pick<IAutoMovieMesh, "skin" | "contact">,
  reaches: ISkinReaches,
  linkOf: (id: string) => number,
  parentOf: (link: number) => number,
): readonly ISkinFold[] {
  const folds: Map<string, ISkinFold> = new Map();
  const add = (from: number, to: number, radius: number): void => {
    if (from === to) return;
    const key: string = `${from}:${to}`;
    folds.set(key, { from, to, radius: Math.max(radius, folds.get(key)?.radius ?? 0) });
  };
  if (contact) {
    const { carriers, pairs } = contact;
    for (const [a, b] of pairs) {
      add(linkOf(carriers[a]!), linkOf(carriers[b]!), reaches.regions[b]!);
      add(linkOf(carriers[b]!), linkOf(carriers[a]!), reaches.regions[a]!);
    }
  }
  reaches.joints.forEach((radius, joint): void => {
    const link: number = linkOf(skin!.joints[joint]!);
    if (radius > 0 && parentOf(link) >= 0) add(parentOf(link), link, radius);
  });
  return [...folds.values()];
}
