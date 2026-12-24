import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceArticulation,
  IAutoMovieAffordanceJoint,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { affordanceFollowedTravel } from "./affordanceFollowedTravel";
import { affordanceTravelRange } from "./affordanceTravelRange";
import { articulationChain } from "./articulationChain";
import { indexAffordances } from "./indexAffordances";
import { prepareArticulationInputLink } from "./prepareArticulationInputLink";
import { prepareArticulationInputPath } from "./prepareArticulationInputPath";

/**
 * A joint's actual travel from a state with at most one authored input per
 * independent degree of freedom, or null for an invalid or duplicated one.
 */
export function articulationTravel(
  affordances: readonly IAutoMovieAffordance[],
  state: Readonly<Record<string, number>>,
  id: string,
): number | null {
  const byId: ReadonlyMap<string, IAutoMovieAffordance> =
    indexAffordances(affordances);
  const path: IAutoMovieAffordanceJoint[] | null = articulationChain(byId, id);
  if (path === null) return null;
  const degree: string = path[path.length - 1]!.id;
  let value: number = 0;
  let found: boolean = false;
  for (const [authored, requested] of Object.entries(state)) {
    const source: IAutoMovieAffordanceJoint[] | null = articulationChain(
      byId,
      authored,
    );
    if (source === null || source[source.length - 1]!.id !== degree) continue;
    if (found) return null;
    const resolved: IAutoMovieAffordanceArticulation.IInput =
      prepareArticulationInputPath(
        source.map((at: IAutoMovieAffordanceJoint) =>
          prepareArticulationInputLink(at, byId),
        ),
        authored,
      )(requested);
    if (!resolved.success || resolved.value === null) return null;
    found = true;
    value = resolved.value.travel;
  }
  for (let k: number = path.length - 2; k >= 0; k--) {
    const joint = path[k]!;
    value = affordanceFollowedTravel(joint.follows!, value);
    const { minimum, maximum } = affordanceTravelRange(joint);
    // Detects coupling arithmetic's own overflow.
    if (
      overflowsBinary64(value) ||
      (minimum !== null && value < minimum) ||
      (maximum !== null && value > maximum)
    )
      return null;
  }
  return value;
}
