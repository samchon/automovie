import type { IAutoMovieSequence, IAutoMovieShot } from "../cinematics";
import type { IAutoMovieEnvironmentDeclaration } from "../environment";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieSuppliedModel,
} from "../model";
import type { IAutoMoviePartModel } from "../part-model";
import type { IAutoMovieRig } from "../rig";
import type { IAutoMovieScene } from "../scene";
import type { IAutoMovieStaging } from "../staging";
import type { IAutoMovieGeneratorInputs } from "./IAutoMovieGeneratorInputs";

/**
 * One independently editable root.
 *
 * An entry is an ordered forest of these
 * nodes, including the empty forest. Inline declarations belong to their
 * enclosing occurrence. References resolve in the same entry.
 *
 * Whatever has a rig is a body for a staging: a model that is declared or supplied,
 * one that a registered generator makes from its own input, or a rig without a picture.
 */
export type IAutoMovieDeclaration =
  | IAutoMovieModelDeclaration
  | IAutoMovieSuppliedModel
  | IAutoMoviePartModel
  | IAutoMovieGeneratorInputs[keyof IAutoMovieGeneratorInputs]
  | IAutoMovieEnvironmentDeclaration
  | IAutoMovieRig
  | IAutoMovieStaging
  | IAutoMovieScene
  | IAutoMovieShot
  | IAutoMovieSequence;
