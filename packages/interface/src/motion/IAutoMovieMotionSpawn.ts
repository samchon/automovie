import type { IAutoMovieCompilerUse } from "../compiler";
import type { IAutoMovieDressing } from "../garment";
import type { IAutoMovieRigidTransform } from "../geometry";
import type {
  IAutoMovieHumanConstructionInput,
  IAutoMovieHumanInput,
} from "../human";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieSuppliedModel,
} from "../model";

/** A new instance. Reusing a subject leaves all other placements untouched. */
export interface IAutoMovieMotionSpawn {
  readonly type: "spawn";
  readonly subject: IAutoMovieCompilerUse<
    | IAutoMovieHumanInput
    | IAutoMovieHumanConstructionInput
    | IAutoMovieModelDeclaration
    | IAutoMovieSuppliedModel
    | IAutoMovieDressing
  >;
  /** Subject to world at entry in metres. */
  readonly frame: IAutoMovieRigidTransform;
}
