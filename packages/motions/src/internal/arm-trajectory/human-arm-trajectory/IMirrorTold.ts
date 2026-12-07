import type { IAutoMovieMotionHumanArmTrajectory } from "@automovie/interface";

/**
 * What a plan tells besides its result: whether it was solved in its mirror
 * image, which `solve` reads to tell a refusal in the author's names, and the
 * solution a refusal for time was reached at, which the caller hands to the
 * plan at the slower time.
 */
export interface IMirrorTold {
  /**
   * Whether the plan read the mirror image.
   */
  flip: boolean;

  /**
   * The solution a `duration` refusal was reached at, in the plan's own
   * reading (mirrored where `flip`), as `ISolved.state` holds one: a path the
   * speed bound alone refuses, which the same path over the span the refusal
   * names meets (Hollerbach 1984), so the replan at that span starts from it
   * (`warm`). Absent for any other end.
   */
  state?: IAutoMovieMotionHumanArmTrajectory.IState;
}
