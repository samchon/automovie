import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";

/**
 * Whether one declaration is a dressing that is laid on the body of another one.
 *
 * A skin and the figure under it are one body, so a dressing on either is worn by both.
 */
export function isWornBy(
  context: IAutoMovieCompilerQueryContext,
  dressing: IDeclarationKey,
  body: IDeclarationKey,
): boolean {
  if (dressing.target !== "dressing") return false;
  const wearer: IDeclarationKey | null = keyOf(
    context.member("dressing", dressing.id, dressing.scope)?.field("wearer")?.value,
    dressing,
  );
  return wearer !== null && nameOf(figureOf(context, wearer)) === nameOf(figureOf(context, body));
}

/** The figure of a skin, and any other declaration itself. */
function figureOf(
  context: IAutoMovieCompilerQueryContext,
  key: IDeclarationKey,
): IDeclarationKey {
  if (key.target !== "skin") return key;
  return keyOf(context.member("skin", key.id, key.scope)?.field("human")?.value, key) ?? key;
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
  return JSON.stringify([target, id, scope.map((owner) => [owner.type, owner.id])]);
}

/** What stands where a declaration uses another one: a reference, or the declaration itself. */
interface IUse {
  readonly type: "reference" | IAutoMovieDeclaration["type"];
  readonly id?: string;
  readonly target?: IAutoMovieDeclaration["type"];
  readonly scope?: readonly IAutoMovieCompilerOwner[];
}
