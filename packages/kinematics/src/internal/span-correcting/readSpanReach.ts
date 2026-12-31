import type { IAutoMovieResolvedSpan } from "@automovie/interface";

import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { ISpanReach } from "./ISpanReach";
import { prepareSpanReach } from "./prepareSpanReach";

/**
 * Find what the solve of a span can read, which stays the same while the times and what no correction changes do.
 *
 * Includes every body in `span.unknowns`, every body referenced by any statement reading
 * those unknowns or listed in `span.statements`, every meeting partner and transitive holder
 * of those bodies, and the last second at which one of these statements reads.
 */
export function readSpanReach(
  timed: ITimed,
  span: IAutoMovieResolvedSpan,
  movement: Pick<IMovement, "gaps" | "masses" | "runs">,
): ISpanReach {
  return prepareSpanReach(timed, movement)(span);
}
