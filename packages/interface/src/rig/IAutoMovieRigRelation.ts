import type { IAutoMovieRigRelationApart } from "./IAutoMovieRigRelationApart";
import type { IAutoMovieRigRelationCovered } from "./IAutoMovieRigRelationCovered";
import type { IAutoMovieRigRelationInside } from "./IAutoMovieRigRelationInside";

/**
 * What holds between parts of a rig in every pose that its ranges admit, unless a staging
 * states by a meeting or a touch what these parts do to each other, such as a hand on the hip
 * of its own body or a load that a crane sets down on its own bed. A touch leaves
 * `inside` in force.
 */
export type IAutoMovieRigRelation =
  | IAutoMovieRigRelationApart
  | IAutoMovieRigRelationInside
  | IAutoMovieRigRelationCovered;
