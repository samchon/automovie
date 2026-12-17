import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffector,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IMotionTermBase } from "./IMotionTermBase";

/**
 * A contact keeps one place in its support over the whole interval.
 *
 * TOWR gives every node of a stance the same variables
 * (`NodesVariablesEEMotion::GetPhaseBasedEEParameterization`), so the place is
 * one value and never one value per sample.
 */
export interface IMotionStayTerm<
  Instant extends string = string,
> extends IMotionTermBase<Instant> {
  /** Discriminator. */
  readonly type: "stay";

  /** The point in contact. */
  readonly effector: IAutoMovieMotionHumanEffector;

  /** The frame the contact travels with. */
  readonly support: IAutoMovieMotionFrameTarget;

  /**
   * The contact's frame in the support's; the place it has as the interval
   * opens when absent.
   */
  readonly place?: IAutoMovieRigidTransform;

  /** The turns and slides the contact may take; none when absent. */
  readonly freedom?: IAutoMovieMotionContactFreedom;
}
