import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceArticulation,
  IAutoMovieAffordanceJoint,
} from "@automovie/interface";

import { articulationChain } from "./articulationChain";
import { articulationReference } from "./articulationReference";
import { indexAffordances } from "./indexAffordances";
import { prepareArticulationInputLink } from "./prepareArticulationInputLink";
import { prepareArticulationInputPath } from "./prepareArticulationInputPath";

/**
 * Prepare one authored input's resolution through explicitly reversible
 * couplings to its independent leader.
 */
export function prepareArticulationInput(
  affordances: readonly IAutoMovieAffordance[],
  id: string,
): (value: number) => IAutoMovieAffordanceArticulation.IInput {
  const byId: ReadonlyMap<string, IAutoMovieAffordance> =
    indexAffordances(affordances);
  const path: IAutoMovieAffordanceJoint[] | null = articulationChain(byId, id);
  return path === null
    ? (value: number): IAutoMovieAffordanceArticulation.IInput =>
        articulationReference(id, value)
    : prepareArticulationInputPath(
        path.map((at: IAutoMovieAffordanceJoint) =>
          prepareArticulationInputLink(at, byId),
        ),
        id,
      );
}
