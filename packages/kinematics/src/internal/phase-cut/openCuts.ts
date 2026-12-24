import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { sayAddress } from "../moment-times/sayAddress";
import { cutFinding } from "./cutFinding";

/** One finding for each statement of a form that is not solved yet. None is passed over. */
export function openCuts(
  statements: readonly IAutoMovieResolvedStatement[],
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const refuse = (what: string, fix: string): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> =>
    cutFinding({
      kind: "unsupported",
      value: null,
      expected: "Statements that are never called off, and shares of a load that stay",
      reason: `${what} is not solved yet.`,
      fix,
    });
  return statements.flatMap(({ address, cuts, statement }: IAutoMovieResolvedStatement) => [
    ...(cuts.length > 0
      ? [refuse(`A group that is called off around ${sayAddress(address)}`, "Leave out the moment that calls the group off.")]
      : []),
    ...(statement.type === "relation" && statement.load?.type === "share" && typeof statement.load.share !== "number"
      ? [refuse(`A share of a load that changes, as in ${sayAddress(address)},`, "State one share, or divide the relation in time.")]
      : []),
  ]);
}
