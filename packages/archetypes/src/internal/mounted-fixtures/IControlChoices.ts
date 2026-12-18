import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";

/** The discrete choices a panel control is made by. */
export interface IControlChoices {
  /** A ball lever or a selector dial. */
  kind: AutoMovieArchetypeControl.Kind;

  /** Which DIN 6337 ball lever. */
  lever?: AutoMovieArchetypeControl.Lever;
}
