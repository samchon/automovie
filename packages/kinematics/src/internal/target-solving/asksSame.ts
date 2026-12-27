import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { sameContent } from "../frame-reading/sameContent";

/**
 * Whether two wishes ask the same of a pose, whatever they are named and whenever they are wanted.
 *
 * Each pass of a repeated act states its wishes anew, so the numbers of the statements tell nothing.
 * Their ranks differ as well, because each wish follows the one before it. A rank decides only which of
 * two wishes gives way, so it tells nothing about a pose that meets both. For clearance wishes
 * repeatAnswer also compares the solved openings used to choose the side of a contact.
 */
export function asksSame(
  a: IAutoMovieResolvedStatement,
  b: IAutoMovieResolvedStatement,
): boolean {
  return a === b ||
    (a.statement.type === "goal" &&
    b.statement.type === "goal" &&
    sameContent(askedBy(a), askedBy(b)));
}

function askedBy(
  { statement, frames, bodies, sets, coordinates, statements }: IAutoMovieResolvedStatement,
): unknown {
  return {
    statement: {
      ...statement,
      id: "",
      location: null,
      when: null,
      required: null,
      rank: null,
      approach: null,
    },
    frames,
    bodies,
    sets,
    coordinates,
    statements,
  };
}
