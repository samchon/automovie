import type { IAutoMovieModelPart } from "@automovie/interface";

import { freezeDrawings } from "./freezeDrawings";

/**
 * Hand out data with parts, so that its reader cannot change what the compiler keeps.
 *
 * Nobody has to write into a drawing, so every part and every reader hold the kept one, frozen.
 * All the rest is copied.
 *
 * @param frozen The kept drawings that are frozen. Whoever hands out the same parts again
 *   passes it, so that no drawing is looked through anew.
 */
export function detachParts<
  Value extends { readonly parts: readonly IAutoMovieModelPart[] },
>(
  value: Value,
  frozen: ReadonlySet<IAutoMovieModelPart["geometry"]> = freezeDrawings(value.parts),
): Value {
  const copy = structuredClone({
    ...value,
    parts: value.parts.map((part) =>
      frozen.has(part.geometry) ? { ...part, geometry: null } : part,
    ),
  });
  return {
    ...copy,
    parts: copy.parts.map((part, i) => ({
      ...part,
      geometry: part.geometry ?? value.parts[i]!.geometry,
    })),
  } as unknown as Value;
}
