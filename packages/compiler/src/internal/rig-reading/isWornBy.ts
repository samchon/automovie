import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import { scopedDeclarationKey } from "../records/scopedDeclarationKey";
import type { IDeclarationKey } from "./IDeclarationKey";
import type { IWornRelations } from "./IWornRelations";

/**
 * Read the carrier and the underlying body once per declared name in this query
 * using caller-supplied declaration relation descriptors.
 */
export function isWornBy(
  context: IAutoMovieCompilerQueryContext,
  relations: IWornRelations,
) {
  const figures = new Map<string, string>();
  const wearers = new Map<string, string | null>();
  return { figure, wearer };

  function figure(body: IDeclarationKey): string {
    const name: string = nameOf(body);
    if (!Object.hasOwn(relations.coverField, body.target)) return name;
    const known = figures.get(name);
    if (known !== undefined) return known;
    const fieldName: string = relations.coverField[body.target]!;
    const member = context.member(body.target, body.id, body.scope) as
      | IFieldReader
      | undefined;
    const underlying = keyOf(member?.field(fieldName)?.value, body);
    const result: string = underlying === null ? name : nameOf(underlying);
    figures.set(name, result);
    return result;
  }

  function wearer(attachment: IDeclarationKey): string | null {
    if (!Object.hasOwn(relations.wearerField, attachment.target)) return null;
    const name: string = nameOf(attachment);
    const known = wearers.get(name);
    if (known !== undefined) return known;
    const fieldName: string = relations.wearerField[attachment.target]!;
    const member = context.member(attachment.target, attachment.id, attachment.scope) as
      | IFieldReader
      | undefined;
    const carrier = keyOf(member?.field(fieldName)?.value, attachment);
    const result = carrier === null ? null : figure(carrier);
    wearers.set(name, result);
    return result;
  }
}

/** Name what a declaration uses, or `null` for one without a name, such as a stated surface. */
function keyOf(
  used: unknown,
  { target, id, scope = [] }: IDeclarationKey,
): IDeclarationKey | null {
  const use = used as IUse | undefined;
  if (use?.id === undefined) return null;
  return use.type === "reference"
    ? { target: use.target!, id: use.id, scope: use.scope ?? [] }
    : { target: use.type, id: use.id, scope: [...scope, { type: target, id }] };
}

function nameOf({ target, id, scope = [] }: IDeclarationKey): string {
  return JSON.stringify([target, scopedDeclarationKey(id, scope)]);
}

/** What stands where a declaration uses another one: a reference, or the declaration itself. */
interface IUse {
  readonly type: "reference" | IAutoMovieDeclaration["type"];
  readonly id?: string;
  readonly target?: IAutoMovieDeclaration["type"];
  readonly scope?: readonly IAutoMovieCompilerOwner[];
}

/** Structural member reader for dynamic relation field names. */
interface IFieldReader {
  readonly field: (name: string) => { readonly value: unknown } | undefined;
}
