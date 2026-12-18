import type {
  IAutoMovieArchetypeError,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { createModelError } from "../model-compiler/createModelError";

/** State what the geometry below a garment refused as errors of that garment. */
export function adoptGarmentErrors(
  name: string,
  sources: readonly IAutoMovieGeometryError[],
): IAutoMovieArchetypeError[] {
  return sources.map((source) => createModelError({
    kind: "parameter",
    archetype: name,
    axis: source.path,
    value: source.value,
    reason: source.reason,
    fix: source.fix,
    source,
  }));
}
