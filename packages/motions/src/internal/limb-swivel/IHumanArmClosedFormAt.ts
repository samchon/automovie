import type {
  IAutoMovieSwivelArcs,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanArmClosedFormPose } from "./IHumanArmClosedFormPose";

/** A limb's closed-form placement bound to one frame of its chain root. */
export interface IHumanArmClosedFormAt {
  /**
   * The swivels the root joint's range admits at a target on a bend branch
   * (Tolani, Goswami and Badler 2000, section 3.2.3).
   *
   * @param target The target, world metres.
   * @param branch The bend branch, clamped to the target's branches.
   * @returns The admissible arcs, degrees; every swivel; none, which the caller
   *   refuses, also where the chain is degenerate or the target at its root.
   */
  admissible(
    target: IAutoMovieVector3,
    branch: number,
  ): IAutoMovieSwivelArcs.IArc[] | "all";

  /**
   * The limb at a key: posed at the admissible swivel nearest a desired one
   * (Tolani, Goswami and Badler 2000, section 3.2.4).
   *
   * @param target The target, world metres.
   * @param branch The bend branch, clamped to the target's branches.
   * @param desired The desired swivel, degrees.
   * @returns The pose; null where no swivel is admissible.
   */
  key(
    target: IAutoMovieVector3,
    branch: number,
    desired: number,
  ): IHumanArmClosedFormPose | null;

  /**
   * The limb at a sample: posed at a prescribed swivel, with no search.
   *
   * @param target The target, world metres.
   * @param branch The bend branch, clamped to the target's branches.
   * @param swivel The swivel, degrees.
   * @returns The pose; null where the chain is degenerate or the target at its
   *   root.
   */
  pose(
    target: IAutoMovieVector3,
    branch: number,
    swivel: number,
  ): IHumanArmClosedFormPose | null;
}
