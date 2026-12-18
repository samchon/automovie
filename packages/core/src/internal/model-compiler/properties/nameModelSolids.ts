import type { IModelContext } from "../IModelContext";
import { findModelMember } from "../findModelMember";

/**
 * The parts and lines of this model that a weight is stated for.
 *
 * @param owner What names them, for the refusal.
 * @throws {Error} If a name is a cell, a nested part or a part without solids.
 */
export function nameModelSolids(
  context: IModelContext,
  names: readonly string[],
  owner: string,
): ReadonlySet<string> {
  for (const name of names) {
    const { member, cell, inner } = findModelMember(context, name);
    if (cell !== null || inner !== null || member.form!.solids.length === 0)
      throw new Error(
        `${owner} names "${name}", which is no solid part or line of its own`,
      );
  }
  return new Set(names);
}
