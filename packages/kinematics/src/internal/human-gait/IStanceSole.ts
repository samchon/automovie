import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

/** Where one foot is at an instant. */
export interface IStanceSole {
  /** The ankle joint's world frame. */
  ankle: IAutoMovieRigidTransform;

  bears: boolean;

  /** Whether it moves over the support while it bears. */
  slides: boolean;

  /** The sole's point that is down or lands next, in the ankle's frame. */
  point: IAutoMovieVector3;

  /** Degrees the toes bend up from the sole, so that they lie flat under a raised heel. */
  toes: number;
}
