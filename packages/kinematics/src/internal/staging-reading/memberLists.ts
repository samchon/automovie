import type {
  IAutoMovieStagingCycle,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

/**
 * The lists of statements that a member of a cycle holds, each with its field: those that repeat,
 * then those before its first and after its last pass where it has any.
 */
export function memberLists(
  { statements, before, after }: Pick<IAutoMovieStagingCycle.IMember, "statements" | "before" | "after">,
): readonly IMemberList[] {
  return [
    { field: "statements", statements },
    ...(before === undefined ? [] : [{ field: "before", statements: before } as const]),
    ...(after === undefined ? [] : [{ field: "after", statements: after } as const]),
  ];
}

/** One list of a member and the field that holds it. */
interface IMemberList {
  /** The field. */
  readonly field: "statements" | "before" | "after";

  /** Its statements. */
  readonly statements: readonly IAutoMovieStagingStatement[];
}
