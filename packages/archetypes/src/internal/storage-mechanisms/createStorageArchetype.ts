import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { dressModel } from "../detail-forms/dressModel";
import { STORAGE_DRESS } from "./STORAGE_DRESS";
import { STORAGE_FORMS } from "./STORAGE_FORMS";
import { declareStorage } from "./declareStorage";
import { drawStorage } from "./drawStorage";
import { storageCount } from "./storageCount";

/** A piece of storage by its name or by the parts its author states. */
export function createStorageArchetype(
  { detail, ...params }: AutoMovieArchetypeStorage.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStorage.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  const form: Readonly<AutoMovieArchetypeStorage.IForm> =
    params.form ?? STORAGE_FORMS[params.kind];
  const count: number = storageCount(form, params);
  return dressModel(
    declareStorage(params, form, count, drawStorage(params, form, count, seed)),
    detail,
    form.matter === "steel" && form.front === "doors" && form.hinges === "left"
      ? STORAGE_DRESS.steelLeft
      : STORAGE_DRESS[form.matter],
  );
}
