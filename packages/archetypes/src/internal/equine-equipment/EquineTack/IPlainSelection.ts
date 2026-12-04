import { type AutoMovieArchetypeEquine } from "../../../animals/AutoMovieArchetypeEquine";

/**
 * Any other tack, which needs no extra dimension.
 */
export interface IPlainSelection {
  kind: Exclude<AutoMovieArchetypeEquine.Tack, "pack">;
}
