import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IHumanCaptureTouch } from "./IHumanCaptureTouch";

/**
 * Find the joints between the two sites of each touch on one figure.
 *
 * Both sites move together above their first common ancestor. Only the two separate
 * branches and the expressly posed joints enter the skin pose.
 *
 * @param rig The figure whose sites and joint parents the touches share.
 * @returns The link names for each touch, independent of the numbering of a staging.
 */
export function prepareHumanTouchLinks(
  { sites = [], joints = [] }: Pick<IAutoMovieModelProducts["rig"], "sites" | "joints">,
): (touch: Pick<IHumanCaptureTouch, "on" | "by" | "from">) => ReadonlySet<string> {
  const above: Map<string, string> = new Map();
  for (const { child, parent } of joints) above.set(child, parent);
  const links: Map<string, string | undefined> = new Map();
  for (const { id, on } of sites)
    if (!links.has(id)) links.set(id, on.type === "link" ? on.id : undefined);
  return ({ on, by, from }) => {
    const given: Set<string> = new Set();
    for (let link = links.get(on); link !== undefined; link = above.get(link)) given.add(link);
    for (let link = links.get(by); link !== undefined; link = above.get(link))
      if (!given.delete(link)) given.add(link);
    for (const { of } of from) given.add(of);
    return given;
  };
}
