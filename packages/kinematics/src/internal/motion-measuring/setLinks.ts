import type {
  IAutoMovieResolvedSet,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { ISetLink } from "./ISetLink";
import { listSolids } from "./listSolids";

/**
 * The links of a group with the solids that count, without those that have none.
 *
 * @param carried Bodies that belong to the group because its own ones carry them. All
 * their solids count.
 */
export function setLinks(
  context: Pick<IMeasureContext, "staging">,
  set: IAutoMovieResolvedSet,
  carried: Iterable<number>,
): readonly ISetLink[] {
  const found: ISetLink[] = [];
  const add = (
    body: number,
    counts: (link: number, solid: number) => boolean,
  ): void => {
    const groups: Map<number, IAutoMovieRigSolid[]> = new Map();
    for (
      const [number, { solid, link }] of
      listSolids(context.staging.bodies[body]!.rig).entries()
    )
      if (counts(link, number)) {
        const group = groups.get(link);
        if (group) group.push(solid);
        else groups.set(link, [solid]);
      }
    for (const [link, solids] of groups) found.push({ body, link, solids });
  };
  for (const { body, links, solids } of set.parts)
    add(body, (link, solid) => links.includes(link) || solids.includes(solid));
  for (const body of carried)
    if (!set.parts.some((part) => part.body === body)) add(body, () => true);
  return found;
}
