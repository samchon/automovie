import type {
  IAutoMovieStagingCycle,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { BESIDE_PASSES } from "./BESIDE_PASSES";

/**
 * The declared statements to which an address in a cycle leads, one list for each member.
 *
 * @param pass What the address states for this cycle. All passes share one declaration.
 */
export function listsOfPass(
  { members }: Pick<IAutoMovieStagingCycle, "members">,
  pass: number | undefined,
): { readonly field: IField; readonly lists: readonly (readonly IAutoMovieStagingStatement[])[] } {
  const field = listsOfPass.fieldOf(pass);
  return {
    field,
    lists: members.map((member): readonly IAutoMovieStagingStatement[] => member[field] ?? []),
  };
}

export namespace listsOfPass {
  /** All numbered passes share the same member lists. */
  export function fieldOf(pass: number | undefined): IField {
    return pass === BESIDE_PASSES.before
      ? "before"
      : pass === BESIDE_PASSES.after
        ? "after"
        : "statements";
  }
}

/** The field of a member in which a statement stands. */
type IField = "statements" | "before" | "after";
