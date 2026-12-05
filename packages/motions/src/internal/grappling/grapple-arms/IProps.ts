import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanGrapple, IAutoMovieMotionHumanActionPlan, AutoMovieHumanSide, AutoMovieHumanoidRegion, IAutoMovieMotionClock } from "@automovie/interface";

/**
 * The scene's arms.
 */
export interface IProps {
  /**
   * The initiator's context.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGrapple.IParams>;

  /**
   * The floor plan, whose posture the hands are laid on.
   */
  floor: IAutoMovieMotionHumanActionPlan;

  /**
   * The partner's region each gripping hand is laid on.
   */
  regions: Readonly<
    Partial<Record<AutoMovieHumanSide, AutoMovieHumanoidRegion>>
  >;

  /**
   * The grip's clock: `reach`, `take`, `release` and `rest`, seconds since
   * the start.
   */
  clock: IAutoMovieMotionClock;

  /**
   * The hand that separates along the sleeve on the release; none when
   * absent.
   */
  sleeve?: AutoMovieHumanSide;
}
