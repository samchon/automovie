import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IQuadrupedRidePoseGoalsGoal } from "./IQuadrupedRidePoseGoalsGoal";

/**
 * One prepared model, reused by independent time samples.
 */
export interface IQuadrupedRidePoseGoalsPrepared<
  Id extends string,
  Dimension extends string,
> {
  /**
   * Emit all four exact chains under one physically feasible body root.
   */
  sample: (
    goals: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRidePoseGoalsGoal>>,
    nod: number,
    preferredRoot: number,
  ) => AutoMovieArchetype<Id, Dimension>;

  /**
   * One contact's model-space frame at the pose `sample` would reach, read from
   * its carrier's chain alone, without solving the limbs or emitting the model;
   * undefined for a contact a limb or a shoulder blade carries, or a grip a
   * held line turns, which only `sample` places.
   */
  frame: (
    goals: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRidePoseGoalsGoal>>,
    nod: number,
    preferredRoot: number,
    id: string,
  ) => IAutoMovieTransform | undefined;

  /**
   * The hindquarters' rigid motion from the neutral model at the pose
   * `sample` would reach, model space, read from the root and the pelvis's
   * turn alone, without solving the limbs or emitting the model.
   */
  quarters: (
    goals: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRidePoseGoalsGoal>>,
    nod: number,
    preferredRoot: number,
  ) => AutoMovieArchetypeFrame.IMotion;
}
