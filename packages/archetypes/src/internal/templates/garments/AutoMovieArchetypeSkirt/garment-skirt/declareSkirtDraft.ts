import type { IAutoMovieCompilerLocation, IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeGarmentDraft } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type { AutoMovieArchetypeSkirt } from "../../../../../templates/garments/AutoMovieArchetypeSkirt";
import { declareSkirt } from "./declareSkirt";

export function declareSkirtDraft(
  location: IAutoMovieCompilerLocation | undefined,
  input: AutoMovieArchetypeSkirt.IDraft,
): IAutoMovieGarmentDeclaration {
  return AutoMovieArchetypeGarmentDraft.draft(location, {
    id: "skirt",
    density: input.density,
    fabric: input.fabric,
    spacing: input.spacing,
    parts: [declareSkirt(input)],
  });
}
