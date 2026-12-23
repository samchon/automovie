import type { IAutoMovieRigRelationApart } from "./IAutoMovieRigRelationApart";
import type { IAutoMovieRigRelationCovered } from "./IAutoMovieRigRelationCovered";
import type { IAutoMovieRigRelationInside } from "./IAutoMovieRigRelationInside";

/** What holds between parts of a rig in every pose that its ranges admit. */
export type IAutoMovieRigRelation =
  | IAutoMovieRigRelationApart
  | IAutoMovieRigRelationInside
  | IAutoMovieRigRelationCovered;
