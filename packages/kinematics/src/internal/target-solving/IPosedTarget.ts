import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
} from "@automovie/interface";

import type { IStated } from "../joint-keeping/IStated";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import type { ITarget } from "./ITarget";

/** A target with its pose. */
export interface IPosedTarget extends ITarget {
  /** Its pose, with rates only where a statement asks for a speed. */
  readonly knot: ISolvedKnot;

  /** What takes its value from this pose. A base states everything else. */
  readonly laid: readonly IAutoMovieResolvedPart.IUnknown[];

  /**
   * The pose from which its departure was counted. A later solve of the same second counts from here
   * too. From the pose that was found the departure would be another one with each solve.
   */
  readonly near: IAutoMovieResolvedPose;

  /** Which freedoms had a value of their own in `near`. The comfort of the rig decided any other. */
  readonly stated: IStated;

  /**
   * Which of them began where the movement stood, because everything that is wished of them held there
   * already. That was seen with one opening, so after another one they begin at their rest. Absent, none did.
   */
  readonly stood?: IStated;
}
