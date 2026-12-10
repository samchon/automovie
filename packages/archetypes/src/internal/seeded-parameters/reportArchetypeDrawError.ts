import type { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/** Send an authored draw refusal to its enclosing construction, if any. */
export function reportArchetypeDrawError(
  errors: AutoMovieArchetypeRefusal[] | undefined,
  refusal: AutoMovieArchetypeRefusal,
): void {
  if (errors === undefined) throw refusal;
  errors.push(refusal);
}
