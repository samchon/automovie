import type { IAutoMovieRenderSubject } from "@automovie/interface";

import { AutoMovieFilmRenderNode } from "../../render/AutoMovieFilmRenderNode";
import type { IClaim } from "./IClaim";

/**
 * One claim for each member of each instanced set and of each formation.
 *
 * A hero of a formation is a node of the scene, whose colour it has.
 */
export function collectSlotClaims(subject: IAutoMovieRenderSubject): IClaim[] {
  const claims: IClaim[] = [];
  function claim(
    kind: string,
    set: string,
    owner: string,
    index: number,
  ): void {
    claims.push({
      id: `${kind}:${set}#${index}`,
      kind,
      label: null,
      owner,
      nodes: [],
      slot: { instanceSet: set, index },
    });
  }
  for (const { id, count } of subject.instanceSets ?? [])
    for (let index: number = 0; index < count; ++index)
      claim("instance-slot", id, `instance-set:${id}`, index);
  for (const { id, count, heroes } of subject.formations ?? []) {
    const nodes: Set<number> = new Set(heroes.map(({ slot }): number => slot));
    for (let index: number = 0; index < count; ++index)
      if (!nodes.has(index))
        claim("formation-slot", id, AutoMovieFilmRenderNode.autoMovieFormationNodeName(id), index);
  }
  return claims;
}
