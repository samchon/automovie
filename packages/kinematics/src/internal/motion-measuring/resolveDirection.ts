import type {
  IAutoMovieDirections,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { ITrackReader } from "./ITrackReader";

/**
 * One direction of a relation or of a goal of place as a measure, or `null` for a statement
 * without one.
 */
export function resolveDirection(
  resolved: IAutoMovieResolvedStatement,
  direction: keyof IAutoMovieDirections,
): ITrackReader | null {
  const { statement, frames } = resolved;
  const [from, to] = frames;
  if (from === undefined || to === undefined) return null;
  if (statement.type === "relation")
    return {
      type: "direction", from, to, direction,
      surfaces: statement.meet === "surfaces" ? resolved.from : -1,
      ...(statement.cord ? { along: resolved } : {}),
    };
  return statement.type === "goal" && statement.aim.type === "frame"
    ? { type: "direction", from, to, direction, surfaces: -1 }
    : null;
}
