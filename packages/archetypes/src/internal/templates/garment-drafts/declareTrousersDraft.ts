import type { IAutoMovieCompilerLocation, IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeGarmentDraft } from "../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type { AutoMovieArchetypeTrousers } from "../../../templates/garments/AutoMovieArchetypeTrousers";
import { AutoMovieArchetypeTrousersBlock } from "../../../templates/garments/AutoMovieArchetypeTrousersBlock";

export function declareTrousersDraft(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeTrousers.IParams<IAutoMovieGarmentDeclaration.Formula>,
): IAutoMovieGarmentDeclaration {
  return AutoMovieArchetypeGarmentDraft.draft(location, {
    id: "trousers",
    density: params.density,
    fabric: params.fabric,
    spacing: params.spacing,
    parts: [AutoMovieArchetypeTrousersBlock.block(params)],
  });
}
