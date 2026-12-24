import type { IAutoMovieCompilerOwner } from "@automovie/interface";

import type { DeclarationKinds } from "./DeclarationKinds";
import type { IDeclarationRows } from "./IDeclarationRows";
import { rowsOf } from "./rowsOf";

/** Tell which owner a nested record is, by what the declaration around it states of the field that holds it. */
export function inlineOwner(
  kinds: DeclarationKinds,
  data: Readonly<Record<string, unknown>>,
  { scope, field, located }: {
    readonly scope: readonly IAutoMovieCompilerOwner[];
    readonly field: string;
    readonly located: boolean;
  },
): IAutoMovieCompilerOwner | undefined {
  if (!Object.hasOwn(data, "id") || data.type === "reference") return;
  const id: string = data.id as string;
  if (located && kinds.has(data.type as string))
    return { type: data.type as string, id };
  const around: IAutoMovieCompilerOwner | undefined = [...scope].reverse().find(
    ({ type }) => kinds.has(type),
  );
  const rows: IDeclarationRows | undefined = around &&
    rowsOf(kinds, around.type, field);
  return rows && { type: rows.type ?? data.type as string, id };
}
