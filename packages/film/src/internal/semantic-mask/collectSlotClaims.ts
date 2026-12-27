import type { IAutoMovieRenderContent } from "@automovie/interface";

import { AutoMovieFilmRenderNode } from "../../render/AutoMovieFilmRenderNode";
import type { IClaim } from "./IClaim";

/**
 * One claim for each member of each population. A hero is a node of the scene,
 * whose colour it has.
 */
export function collectSlotClaims(subject: IAutoMovieRenderContent): IClaim[] {
  return (subject.populations ?? []).flatMap((
    { id, count, heroes },
  ): IClaim[] => {
    const nodes: ReadonlySet<number> = new Set(
      heroes.map(({ slot }): number => slot),
    );
    const owner: string = AutoMovieFilmRenderNode.autoMoviePopulationNodeName(id);
    const claims: IClaim[] = [];
    for (let index: number = 0; index < count; ++index)
      if (!nodes.has(index))
        claims.push({
          id: `population-slot:${id}#${index}`,
          kind: "population-slot",
          label: null,
          owner,
          nodes: [],
          slot: { population: id, index },
        });
    return claims;
  });
}
