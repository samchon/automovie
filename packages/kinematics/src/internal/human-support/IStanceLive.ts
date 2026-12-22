import type { IAutoMovieResolvedBones, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IPosture } from "./IPosture";

/** A supported body as the reference has it at one instant, before any limb follows its hold. */
export interface IStanceLive {
  second: number;
  left: boolean;
  posture: IPosture;

  /** The bones of the posture in the root's frame. */
  bones: IAutoMovieResolvedBones;
  root: IAutoMovieRigidTransform;

  /** Metres per second. `null` where a bearing part of the trunk leads the root. */
  velocity: IAutoMovieVector3 | null;
}
