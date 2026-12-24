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
 * Whatever has a rig is a body for a staging: a model that is declared or supplied,
 * a realistic person, whose generator takes measures in place of parts, or a rig
 * without a picture.
 */
export type IAutoMovieDeclaration =
  | IAutoMovieModelDeclaration
  | IAutoMovieSuppliedModel
  | IAutoMovieHumanInput
  | IAutoMovieHumanConstructionInput
  | IAutoMovieGarmentDeclaration
  | IAutoMovieDressing
  | IAutoMovieEnvironmentDeclaration
  | IAutoMovieRig
  | IAutoMovieStaging
  | IAutoMovieScene
  | IAutoMovieShot
  | IAutoMovieSequence;
