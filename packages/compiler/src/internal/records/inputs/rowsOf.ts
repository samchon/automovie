import type { DeclarationKinds } from "./DeclarationKinds";
import type { IDeclarationRows } from "./IDeclarationRows";

/** What a kind states about the rows of one field, or `undefined` when they own nothing. */
export function rowsOf(
  kinds: DeclarationKinds,
  type: string,
  field: string,
): IDeclarationRows | undefined {
  const rows: Readonly<Record<string, IDeclarationRows>> | undefined = kinds.get(
    type,
  )?.rows;
  return rows && Object.hasOwn(rows, field) ? rows[field] : undefined;
}
