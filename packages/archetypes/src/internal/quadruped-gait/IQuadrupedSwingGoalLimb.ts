import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { EquineFootworkLimbGoal } from "../equine-footing/EquineFootworkLimbGoal";
import type { IEquineTuckFores } from "../equine-footing/IEquineTuckFores";
import type { QuadrupedPoleSwingCrossings } from "./QuadrupedPoleSwingCrossings";

/**
 * One hoof's inputs to its goal reader.
 */
export interface IQuadrupedSwingGoalLimb {
  limb: AutoMovieArchetypeQuadrupedBody.Limb;
  rest: readonly IAutoMovieVector3[];
  clear: (point: IAutoMovieVector3) => IAutoMovieVector3;
  crossings: QuadrupedPoleSwingCrossings | undefined;
  goal: EquineFootworkLimbGoal;
  tuck: IEquineTuckFores[AutoMovieArchetypeQuadrupedBody.Limb];
}
