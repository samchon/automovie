import type { IAutoMovieCompilerOwner } from "@automovie/interface";

import type { DeclarationKinds } from "./DeclarationKinds";
import type { IDeclarationRows } from "./IDeclarationRows";

/**
 * Tell which owner a nested record is: a declaration by its own kind, or a row by what is
 * stated of the field that holds it. A row without a name, or with a tag that its field
 * does not take, owns nothing, and `tell` hears which of its fields is at fault.
 */
export function ownerOf(
  kinds: DeclarationKinds,
  data: Readonly<Record<string, unknown>>,
  row: IDeclarationRows | undefined,
  tell?: (field: string, expected: string) => void,
): IAutoMovieCompilerOwner | undefined {
  const name = row?.nameField ?? "id";
  const id = data[name];
  const type = data.type;
  if (type === "reference") return undefined;
  if (row && typeof id !== "string") {
    tell?.(name, "A string that names the row");
    return undefined;
  }
  if (Object.hasOwn(data, "id") && kinds.has(type as string))
    return { type: type as string, id: id as string };
  if (!row) return undefined;
  if (typeof row.type === "string") return { type: row.type, id: id as string };
  if (typeof type !== "string" || (row.type && !row.type.includes(type))) {
    tell?.(
      "type",
      row.type
        ? `One of ${row.type.join(", ")}`
        : "A string that tells its kind",
    );
    return undefined;
  }
  return { type, id: id as string };
}
