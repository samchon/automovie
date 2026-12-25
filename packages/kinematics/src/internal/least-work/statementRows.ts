import type {
  IAutoMovieDirections,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/** Count the numbers that a statement compares at one moment. */
export function statementRows(
  { statement }: IAutoMovieResolvedStatement,
): number {
  if (statement.type === "relation") return heldDirections(statement.hold);
  if (statement.type === "goal")
    return statement.aim.type === "measure" ? 1 : heldDirections(statement.aim.hold) + (statement.aim.velocity === undefined ? 0 : 3);
  if (statement.type === "keys")
    return Math.max(...statement.keys.map((
    { values },
  ): number => values.length));
  if (statement.type === "path")
    return statement.course.type === "rate" ? 1 : statement.course.attitude === undefined || statement.course.attitude.type === "free" ? 3 : 6;
  return 1;
}

/** Of six directions those that are not open. One that is not stated is held. */
function heldDirections(
  hold: { readonly [Key in keyof IAutoMovieDirections]?: { readonly type: string } } | undefined,
): number {
  return 6 -
    Object.values(hold ?? {}).filter((direction): boolean => direction?.type === "open").length;
}
