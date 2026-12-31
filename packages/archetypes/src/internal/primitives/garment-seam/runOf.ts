import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentSeam } from "../../../primitives/garment/AutoMovieArchetypeGarmentSeam";

/** Read a run name with its optional presence condition. */
export function runOf(
  entry: AutoMovieArchetypeGarmentSeam.IRunName,
): { readonly run: string; readonly when?: IAutoMovieGarmentDeclaration.IPresence } {
  return typeof entry === "string" ? { run: entry } : entry;
}
