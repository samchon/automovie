import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { isArchetypeError } from "./isArchetypeError";
import { refusedArchetypeConstruction } from "./refusedArchetypeConstruction";

/** Report a prepared value or its recoverable archetype finding. */
export function prepareArchetypeOperation<Value>(prepare: () => Value): AutoMovieArchetype.IAdmission<Value> {
  try {
    return { success: true, value: prepare() };
  } catch (error) {
    if (!isArchetypeError(error)) throw error;
    return refusedArchetypeConstruction([error]);
  }
}
