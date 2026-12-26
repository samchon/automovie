import type { IPatchSystem } from "./IPatchSystem";
import type { IPatchTerm } from "./IPatchTerm";

/** Eliminations of the two matrices that one step of a patch solves. */
export interface IPatchSystems {
  /** The energy of the displacement and its damping. */
  bend: (
    terms: readonly IPatchTerm[],
    places: ArrayLike<number>,
  ) => IPatchSystem;

  /** The harmonic continuation of the Gauss curvature. */
  gauss: (
    terms: readonly IPatchTerm[],
    places: ArrayLike<number>,
  ) => IPatchSystem;
}
