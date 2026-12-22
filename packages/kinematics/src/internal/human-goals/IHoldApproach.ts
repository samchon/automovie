import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

/** How far a part has come to its hold at an instant. */
export interface IHoldApproach {
  /** 0 on the pose beneath, 1 while the hold lasts. */
  readonly share: number;
  readonly touch: boolean;
  /** Between the frame that the pose beneath shows and the frame of the hold. */
  place(rest: Frame, held: Frame): Frame;
}
