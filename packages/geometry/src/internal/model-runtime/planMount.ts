import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { IModelMount } from "./IModelMount";

/** Find the wearer of a model in the nearest scope, and the measures that the model takes from it. */
export function planMount(
  context: IAutoMovieCompilerQueryContext,
  owner: IAutoMovieCompilerQueryContext.IMember<IAutoMovieModelDeclaration>,
  scope: readonly IAutoMovieCompilerOwner[],
  attachment: IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IAttachment>,
): IModelMount.IPlan {
  const { wearer, ...mount } = attachment;
  const names = new Set<keyof IAutoMovieBodyMeasure>();
  for (
    const name of
    Object.values(owner.child("draw")?.child("wearer")?.value ?? {})
  )
    if (name !== undefined) names.add(name);
  let chain: readonly IAutoMovieCompilerOwner[] = wearer.scope ??
    [...scope, { type: "model", id: owner.id }];
  if (!wearer.scope)
    while (
    chain.length &&
    !context.member(wearer.target, wearer.id, chain)
  )
    chain = chain.slice(0, -1);
  return {
    ...mount,
    names: [...names],
    wearer: { target: wearer.target, id: wearer.id, scope: chain },
  };
}
