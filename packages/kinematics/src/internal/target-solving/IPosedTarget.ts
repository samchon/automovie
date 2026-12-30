import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
} from "@automovie/interface";

import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import type { IStartOf } from "./IStartOf";
import type { ITarget } from "./ITarget";

/** A target with its pose. */
export interface IPosedTarget extends ITarget {
  /** The pose is usable, but answering again must reproduce its findings. */
  readonly reported?: true;

  /** Its pose, with rates only where a statement asks for a speed. */
  readonly knot: ISolvedKnot;

  /** What takes its value from this pose. A base states everything else. */
  readonly laid: readonly IAutoMovieResolvedPart.IUnknown[];

  /**
   * The pose from which its departure was counted. A later solve of the same second counts from here
   * too. From the pose that was found the departure would be another one with each solve.
   */
  readonly near: IAutoMovieResolvedPose;

  /**
   * What gave each freedom its value in `near`. That a wish held where the movement stood was seen with
   * one opening, so after another one such a freedom begins at its rest.
   */
  readonly starts: IStartOf;
}
