import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedRidePoseGoalsPrepared } from "./IQuadrupedRidePoseGoalsPrepared";
import type { IQuadrupedRidePoseGoal } from "./IQuadrupedRidePoseGoal";

/**
 * Reuse one model binding to admit independent samples on its action clock.
 */
export type IQuadrupedRidePosePrepared<
  Id extends string,
  Dimension extends string,
> = (
  goals: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRidePoseGoal>>,
  nod: number,
  preferredRoot: number,
) => IQuadrupedRidePoseGoalsPrepared<Id, Dimension>;
