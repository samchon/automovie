import { type AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";

/**
 * Any other tack, which needs no extra dimension.
 */
export interface IEquineTackPlainSelection {
  kind: Exclude<AutoMovieArchetypeEquine.Tack, "pack">;
}
