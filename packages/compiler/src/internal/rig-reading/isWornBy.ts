import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";

/** Read the wearer and the underlying figure once per declared name in this query. */
export function isWornBy(context: IAutoMovieCompilerQueryContext) {
  const figures = new Map<string, string>();
  const wearers = new Map<string, string | null>();
  return { figure, wearer };

  function figure(body: IDeclarationKey): string {
    const name: string = nameOf(body);
    if (body.target !== "skin") return name;
    const known = figures.get(name);
    if (known !== undefined) return known;
    const human = keyOf(
      context.member("skin", body.id, body.scope)?.field("human")?.value,
      body,
    );
    const result: string = human === null ? name : nameOf(human);
    figures.set(name, result);
    return result;
  }

  function wearer(dressing: IDeclarationKey): string | null {
    if (dressing.target !== "dressing") return null;
    const name: string = nameOf(dressing);
    const known = wearers.get(name);
    if (known !== undefined) return known;
    const worn = keyOf(
      context.member("dressing", dressing.id, dressing.scope)?.field("wearer")?.value,
      dressing,
    );
    const result = worn === null ? null : figure(worn);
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
  return JSON.stringify([
    target,
    id,
    scope.map((owner) => [owner.type, owner.id]),
  ]);
}

/** What stands where a declaration uses another one: a reference, or the declaration itself. */
interface IUse {
  readonly type: "reference" | IAutoMovieDeclaration["type"];
  readonly id?: string;
  readonly target?: IAutoMovieDeclaration["type"];
  readonly scope?: readonly IAutoMovieCompilerOwner[];
}
