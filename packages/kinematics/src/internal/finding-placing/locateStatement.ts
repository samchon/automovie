import type {
  IAutoMovieStagingAddress,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { findDeclaration } from "./findDeclaration";

/**
 * Find where the author wrote a statement, as the steps from the staging to it.
 *
 * All passes of a cycle have one place, because they were written once.
 */
export function locateStatement(
  statements: readonly IAutoMovieStagingStatement[],
  address: IAutoMovieStagingAddress,
): readonly (string | number)[] {
  return findDeclaration(statements, address).at;
}
