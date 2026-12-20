import type { IAutoMovieSequence, IAutoMovieShot } from "../cinematics";
import type { IAutoMovieEnvironmentDeclaration } from "../environment";
import type { IAutoMovieDressing, IAutoMovieGarmentDeclaration } from "../garment";
import type { IAutoMovieHumanConstructionInput, IAutoMovieHumanInput } from "../human";
import type { IAutoMovieModelDeclaration, IAutoMovieSuppliedModel } from "../model";
import type { IAutoMovieMotionDefinition, IAutoMovieMotionPerformance } from "../motion";
import type { IAutoMovieScene } from "../scene";

/**
 * One independently editable root.
 *
 * An entry is an ordered forest of these
 * nodes, including the empty forest. Inline declarations belong to their
 * enclosing occurrence. References resolve in the same entry.
 */
export type IAutoMovieDeclaration =
  | IAutoMovieModelDeclaration
  | IAutoMovieSuppliedModel
  | IAutoMovieHumanInput
  | IAutoMovieHumanConstructionInput
  | IAutoMovieGarmentDeclaration
  | IAutoMovieDressing
  | IAutoMovieEnvironmentDeclaration
  | IAutoMovieMotionDefinition
  | IAutoMovieMotionPerformance
  | IAutoMovieScene
  | IAutoMovieShot
  | IAutoMovieSequence;
