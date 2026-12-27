import type {
  IAutoMovieStagingAddress,
  IAutoMovieStagingCycle,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { findDeclaration } from "../finding-placing/findDeclaration";

/** The cycle that the author wrote at an address, or `null` when something else stands there. */
export function declaredCycle(
  statements: readonly IAutoMovieStagingStatement[],
  address: IAutoMovieStagingAddress,
): IAutoMovieStagingCycle | null {
  const { node } = findDeclaration(statements, address);
  return node?.type === "cycle" ? node : null;
}
