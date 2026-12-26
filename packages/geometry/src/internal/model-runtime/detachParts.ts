import type { IAutoMovieModelPart } from "@automovie/interface";

import { freezeData } from "./freezeData";

/**
 * Hand out data with parts, so that its reader cannot change what the compiler keeps.
 *
 * Nobody has to write into a drawing, so every part and every reader hold the kept one,
 * frozen. A drawing with a typed array cannot be frozen and is copied with all the rest.
 */
export function detachParts<
  Value extends { readonly parts: readonly IAutoMovieModelPart[] },
>(value: Value): Value {
  /** Whether each drawing is frozen. One that several parts show is walked once. */
  const frozen: Map<IAutoMovieModelPart["geometry"], boolean> = new Map();
  const shared: readonly (IAutoMovieModelPart["geometry"] | null)[] =
    value.parts.map(({ geometry }) => {
      const known: boolean = frozen.get(geometry) ?? freezeData(geometry);
      frozen.set(geometry, known);
      return known ? geometry : null;
    });
  const copy = structuredClone({
    ...value,
    parts: value.parts.map((part, i) =>
      shared[i] ? { ...part, geometry: null } : part,
    ),
  });
  return {
    ...copy,
    parts: copy.parts.map((part, i) => ({
      ...part,
      geometry: shared[i] ?? part.geometry,
    })),
  } as unknown as Value;
}
