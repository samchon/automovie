import type { IAutoMovieResolvedStatement } from "@automovie/interface";

/**
 * A statement that asks for nothing any more.
 *
 * It keeps its number and its moments, so every other statement and every duration still
 * names what it named.
 */
export function muteStatement(
  resolved: IAutoMovieResolvedStatement,
): IAutoMovieResolvedStatement {
  const { id, location } = resolved.statement;
  return {
    ...resolved,
    statement: { type: "instant", id, location },
    frames: [],
    bodies: new Int32Array(0),
    sets: [],
    statements: new Int32Array(0),
    coordinates: [],
    rank: null,
  };
}
