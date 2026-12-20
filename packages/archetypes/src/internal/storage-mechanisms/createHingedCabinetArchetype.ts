import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeHingedCabinet } from "../../models/furniture/AutoMovieArchetypeHingedCabinet";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { declareLocker } from "./declareLocker";
import { declareWardrobe } from "./declareWardrobe";
import { drawStorage } from "./drawStorage";

/** A two-door wardrobe or a single-tier steel locker. */
export function createHingedCabinetArchetype(
  params: AutoMovieArchetypeHingedCabinet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHingedCabinet.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  const declare = params.kind === "locker" ? declareLocker : declareWardrobe;
  return declare(drawStorage(params.kind, params, seed), params);
}
