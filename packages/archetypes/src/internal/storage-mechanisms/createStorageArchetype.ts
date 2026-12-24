import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { STORAGE_FORMS } from "./STORAGE_FORMS";
import { declareStorage } from "./declareStorage";
import { drawStorage } from "./drawStorage";
import { storageCount } from "./storageCount";

/** A piece of storage by its name or by the parts its author states. */
export function createStorageArchetype(
  params: AutoMovieArchetypeStorage.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStorage.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  const form: Readonly<AutoMovieArchetypeStorage.IForm> =
    params.form ?? STORAGE_FORMS[params.kind];
  const count: number = storageCount(form, params);
  return declareStorage(params, form, count, drawStorage(params, form, count, seed));
}
