import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

/**
 * Find the action that a law refused: the one it was binding, or else the first
 * that the path of an error names.
 */
export function refusedAction(
  actions: readonly IHumanAction[],
  visited: Reader.IAction | undefined,
  errors: readonly IAutoMovieCompilerFinding[],
): IHumanAction | undefined {
  if (visited) return actions.find(({ row }) => row === visited);
  const performers = new Set(actions.map(({ row }) => row.performer));
  for (const { segments } of errors) {
    const owner = segments.find(
      (segment) => typeof segment === "string" && performers.has(segment),
    );
    const named = actions.find(({ row }) => segments.includes(row.action) &&
      (owner === undefined || row.performer === owner));
    if (named) return named;
  }
  return undefined;
}
