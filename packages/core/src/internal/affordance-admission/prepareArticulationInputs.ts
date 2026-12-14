import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceArticulation,
} from "@automovie/interface";

import { ARTICULATION_KINDS } from "./ARTICULATION_KINDS";
import type { IArticulationInputLink } from "./IArticulationInputLink";
import { articulationChain } from "./articulationChain";
import { articulationReference } from "./articulationReference";
import { prepareArticulationInputLink } from "./prepareArticulationInputLink";
import { prepareArticulationInputPath } from "./prepareArticulationInputPath";

/**
 * Stage the authored inputs of a fixed model once: one link per articulation
 * and one resolver per valid chain, shared by every later state read.
 */
export function prepareArticulationInputs(
  byId: ReadonlyMap<string, IAutoMovieAffordance>,
): (id: string, value: number) => IAutoMovieAffordanceArticulation.IInput {
  const links: Map<string, IArticulationInputLink> = new Map();
  for (const at of byId.values())
    if (ARTICULATION_KINDS.includes(at.kind))
      links.set(at.id, prepareArticulationInputLink(at, byId));
  const readers: Map<
    string,
    (value: number) => IAutoMovieAffordanceArticulation.IInput
  > = new Map();
  for (const id of links.keys()) {
    const path: IAutoMovieAffordance[] | null = articulationChain(byId, id);
    if (path !== null)
      readers.set(
        id,
        prepareArticulationInputPath(
          path.map(
            (entry: IAutoMovieAffordance): IArticulationInputLink =>
              links.get(entry.id)!,
          ),
          id,
        ),
      );
  }
  return (id: string, value: number): IAutoMovieAffordanceArticulation.IInput =>
    readers.get(id)?.(value) ?? articulationReference(id, value);
}
