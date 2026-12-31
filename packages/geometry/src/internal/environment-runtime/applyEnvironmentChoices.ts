import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import { prepareRepeatSelection } from "./prepareRepeatSelection";

/** Copy only the path to a selected layout. A repeated child consumes its member key as well. */
export function applyEnvironmentChoices(
  declaration: IAutoMovieEnvironmentDeclaration,
  path: readonly string[],
  choices: Readonly<Record<string, string>>,
): IAutoMovieEnvironmentDeclaration {
  if (!path.length)
    return { ...declaration, choices: { ...declaration.choices, ...choices } };
  if (!declaration.space) return declaration;
  const repeats = prepareRepeatSelection(declaration.space);
  function update(space: IAutoMoviePartSpace, index: number): IAutoMoviePartSpace {
    if (index === path.length)
      return space.layout
        ? { ...space, layout: { ...space.layout, choices: { ...space.layout.choices, ...choices } } }
        : space;
    const children: readonly IAutoMoviePartSpace.IChild[] | undefined = space.children;
    if (!children) return space;
    const position: number = children.findIndex((child) => child.name === path[index]);
    if (position < 0) return space;
    const child: IAutoMoviePartSpace.IChild = children[position]!;
    let replacement: IAutoMoviePartSpace.IChild;
    if (child.repeat) {
      const key: string | undefined = path[index + 1];
      if (key === undefined || repeats.ordinal(child.repeat, path, index, key) === undefined) return space;
      const { byKey } = child.repeat;
      const override: IAutoMoviePartSpace.IChildRepeatOverride | undefined =
        byKey && Object.hasOwn(byKey, key) ? byKey[key] : undefined;
      const original: IAutoMoviePartSpace = override?.space ?? child.space;
      const changed: IAutoMoviePartSpace = update(original, index + 2);
      if (changed === original) return space;
      replacement = {
        ...child,
        repeat: { ...child.repeat, byKey: { ...byKey, [key]: { ...override, space: changed } } },
      };
    } else {
      const changed: IAutoMoviePartSpace = update(child.space, index + 1);
      if (changed === child.space) return space;
      replacement = { ...child, space: changed };
    }
    const next: IAutoMoviePartSpace.IChild[] = children.slice();
    next[position] = replacement;
    return { ...space, children: next };
  }
  const space: IAutoMoviePartSpace = update(declaration.space, 0);
  return space === declaration.space ? declaration : { ...declaration, space };
}
