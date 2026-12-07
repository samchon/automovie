import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBodyFitTypes,
} from "@automovie/interface";

/**
 * One prepared group, irrespective of the order the caller named its bones.
 */
export type IHeldGroup = Pick<
  IAutoMovieMotionHumanBodyFitTypes.IExteriorContact,
  "subject" | "part"
> & {
  /**
   * Each of the distinct bones allowed to carry the contact.
   */
  bones: readonly AutoMovieHumanoidBone[];
};
