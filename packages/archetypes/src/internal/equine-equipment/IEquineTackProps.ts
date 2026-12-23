import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";

/** Measurements available to a fitting on the selected configurations. */
export type IEquineTackProps<T extends AutoMovieArchetypeEquine.Tack = AutoMovieArchetypeEquine.Tack> =
  Extract<AutoMovieArchetypeEquine.IParams, { tack: T }> & {
    /** Every tack size, the author's own or the stock one. */
    fit: AutoMovieArchetypeEquine.IFittings;
  };
