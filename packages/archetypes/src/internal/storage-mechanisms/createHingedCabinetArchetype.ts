import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeHingedCabinet } from "../../models/furniture/AutoMovieArchetypeHingedCabinet";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { declareLocker } from "./declareLocker";
import { declareWardrobe } from "./declareWardrobe";
import { drawStorage } from "./drawStorage";

/** A two-door wardrobe or a single-tier steel locker. */
export function createHingedCabinetArchetype(
  params: AutoMovieArchetypeHingedCabinet.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHingedCabinet.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawStorage(params.kind, params, seed),
  );
  if (!dimensions.success) return dimensions;
  const declare: (
    dimensions: IAutoMovieModelDimensions<
      AutoMovieArchetypeStorage.Dimension,
      object
    >,
    id: string | undefined,
  ) => IAutoMovieModelDeclaration<
    AutoMovieArchetypeHingedCabinet.Affordance,
    AutoMovieArchetypeStorage.Dimension
  > = params.kind === "locker" ? declareLocker : declareWardrobe;
  return AutoMovieArchetype.compile(declare(dimensions.value, params.id));
}
