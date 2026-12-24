import type { IAutoMovieSequence, IAutoMovieShot } from "../cinematics";
import type { IAutoMovieEnvironmentDeclaration } from "../environment";
import type {
  IAutoMovieDressing,
  IAutoMovieGarmentDeclaration,
} from "../garment";
import type {
  IAutoMovieHumanConstructionInput,
  IAutoMovieHumanInput,
} from "../human";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieSuppliedModel,
} from "../model";
import type {
  IAutoMovieMotionDefinition,
  IAutoMovieMotionPerformance,
} from "../motion";
import type { IAutoMovieRig } from "../rig";
import type { IAutoMovieScene } from "../scene";
import type { IAutoMovieStaging } from "../staging";

/**
 * One independently editable root.
 *
 * An entry is an ordered forest of these
 * nodes, including the empty forest. Inline declarations belong to their
 * enclosing occurrence. References resolve in the same entry.
 *
 * @todo Waits for the engine's one declaration of a model by a registered
 *   generator, and its contacts that begin. Then those replace the human fields
 *   here.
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
  | IAutoMovieRig
  | IAutoMovieStaging
  | IAutoMovieScene
  | IAutoMovieShot
  | IAutoMovieSequence;
