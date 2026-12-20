import type {
  IAutoMovieBodyMeasure, IAutoMovieCompilerOwner, IAutoMovieCompilerQueryContext,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { IModelMount } from "./IModelMount";

/** Resolve a skin to its Human use without constructing any surface. */
export function planMount(
  context: IAutoMovieCompilerQueryContext,
  owner: IAutoMovieCompilerQueryContext.IMember<IAutoMovieModelDeclaration>,
  scope: readonly IAutoMovieCompilerOwner[],
  attachment: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IAttachment>,
): IModelMount.IPlan {
  const { wearer, ...mount } = attachment;
  const names = new Set<keyof IAutoMovieBodyMeasure>();
  for (const name of Object.values(owner.child("draw")?.child("wearer")?.value ?? {}))
    if (name !== undefined) names.add(name);
  const plan = { ...mount, names: [...names] };
  const chain = wearer.scope ?? find(wearer.target, wearer.id, [...scope, { type: "model", id: owner.id }]);
  if (wearer.target === "skin") {
    const skin = context.member("skin", wearer.id, chain);
    if (!skin) throw new RangeError(`Missing skin ${wearer.id}`);
    const human = skin.field("human")!.value;
    const inner: readonly IAutoMovieCompilerOwner[] = [...chain, { type: "skin", id: wearer.id }];
    return { ...plan, wearer: { target: "human", id: human.id,
      scope: human.type === "reference" ? human.scope ?? find("human", human.id, inner) : inner } };
  }
  if (wearer.target === "human")
    return { ...plan, wearer: { target: "human", id: wearer.id, scope: chain } };
  if (names.size) throw new RangeError("Named body measurements require a Human wearer");
  return { ...plan, wearer: { target: wearer.target, id: wearer.id, scope: chain } };

  function find(
    type: typeof wearer.target, id: string, path: readonly IAutoMovieCompilerOwner[],
  ): readonly IAutoMovieCompilerOwner[] {
    while (path.length && !context.member(type, id, path)) path = path.slice(0, -1);
    return path;
  }
}
