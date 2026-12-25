import type { IAutoMovieMesh } from "@automovie/interface";

import type { ISkinFold } from "./ISkinFold";
import type { ISkinReaches } from "./ISkinReaches";

/**
 * List what the surface of a skin follows: the two sides of every contact that is
 * resolved, and with correctives or strain each joint between the links of the
 * skin.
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
  const add = (from: number, to: number): void => {
    if (from !== to) folds.set(`${from}:${to}`, { from, to });
  };
  if (contact)
    for (const [a, b] of contact.pairs)
      add(linkOf(contact.carriers[a]!), linkOf(contact.carriers[b]!));
  reaches.joints.forEach((reach, joint): void => {
    const link: number = linkOf(skin!.joints[joint]!);
    if (reach > 0 && parentOf(link) >= 0) add(parentOf(link), link);
  });
  return [...folds.values()];
}
