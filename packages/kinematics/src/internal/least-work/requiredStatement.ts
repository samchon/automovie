import type { IAutoMovieResolvedStatement } from "@automovie/interface";

/** The reader judges these statements even when no body has a picture. */
export function requiredStatement({ statement }: IAutoMovieResolvedStatement): boolean {
  return statement.type === "condition" ||
    statement.type === "set" ||
    (statement.type === "goal" && statement.required === true) ||
    (statement.type === "instant" && statement.at?.type === "event") ||
    (statement.type === "lock" && statement.while !== undefined);
}
