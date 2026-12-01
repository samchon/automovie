import type {
  AutoMovieHumanoidBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/*
 * A limb's solution at one second, about its goal's frame.
 */
export interface IHumanFitSample {
  /* The second. */
  seconds: number;

  /* The frame of the bone the limb hangs from. */
  parent: IAutoMovieRigidTransform;

  /* The goal's frame. */
  goal: IAutoMovieRigidTransform;

  /* The end joint's frame in the goal's. */
  end: IAutoMovieRigidTransform;

  /* The swivel, degrees. */
  swivel: number;

  /* The middle joint's twist, degrees. */
  twist: number;

  /* The bend branch. */
  branch: number;

  /* Whether the goal states a rotation. */
  turned: boolean;

  /* The bone the goal rides; the world when absent. */
  on: AutoMovieHumanoidBone | undefined;

  /* The solved joints, from the root to the end, clinical degrees. */
  joints: readonly (readonly [number, number, number])[];
}
