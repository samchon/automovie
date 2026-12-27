import type { IAutoMovieModelSubstance } from "@automovie/interface";

import { COMMON_MATERIALS } from "./COMMON_MATERIALS";

/**
 * The record of each named material: the one of its identifier among `own`, else that of a
 * common material. A name that neither knows has no entry.
 */
export function namedSubstances(
  names: Iterable<string>,
  own: Readonly<Record<string, IAutoMovieModelSubstance>> = {},
): Readonly<Record<string, IAutoMovieModelSubstance>> {
  const found: Map<string, IAutoMovieModelSubstance> = new Map();
  for (const name of names)
    if (Object.hasOwn(own, name)) found.set(name, own[name]!);
    else if (Object.hasOwn(COMMON_MATERIALS, name))
      found.set(name, COMMON_MATERIALS[name]!);
  return Object.fromEntries(found);
}
