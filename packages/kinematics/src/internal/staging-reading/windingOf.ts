import type {
  IAutoMovieStagingAimFrame,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

/** The two headings from which a goal still has to count its whole turns, or `null` for all else. */
export function windingOf(
  node: IAutoMovieStagingStatement,
): IAutoMovieStagingAimFrame.IWinding | null {
  if (node.type !== "goal" || node.aim.type !== "frame") return null;
  const count: IAutoMovieStagingAimFrame.IDeclaredTurns["count"] | undefined = node.aim.turns?.count;
  return typeof count === "object" ? count : null;
}
