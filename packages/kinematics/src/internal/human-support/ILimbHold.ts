import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IStanceLive } from "./IStanceLive";

/** One hold of a hand or a foot. */
export interface ILimbHold {
  start: number;
  end: number;

  /** Whether the hold has an attitude. */
  turned: boolean;

  /** The point that touches, in the hand's or the foot's bone. */
  contact: IAutoMovieVector3 | null;

  /** The hand's or the foot's world frame while it holds. */
  at: (live: IStanceLive) => IAutoMovieRigidTransform;
}
