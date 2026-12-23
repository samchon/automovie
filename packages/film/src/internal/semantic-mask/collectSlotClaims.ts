import type { IAutoMovieRenderSubject } from "@automovie/interface";

import type { IClaim } from "./IClaim";

/** One claim for each member of each instanced set. */
export function collectSlotClaims(subject: IAutoMovieRenderSubject): IClaim[] {
  const claims: IClaim[] = [];
  for (const { id, count } of subject.instanceSets ?? [])
    for (let index: number = 0; index < count; ++index)
      claims.push({
        id: `instance-slot:${id}#${index}`,
        kind: "instance-slot",
        label: null,
        owner: `instance-set:${id}`,
        nodes: [],
        slot: { instanceSet: id, index },
      });
  return claims;
}
