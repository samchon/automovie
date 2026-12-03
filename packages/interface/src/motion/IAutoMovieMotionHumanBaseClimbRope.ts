import type { IAutoMovieMotionFrameTargetSite } from "./IAutoMovieMotionFrameTargetSite";

/** A vertical rope or pole climbed with the hands and the locked feet. */
export interface IAutoMovieMotionHumanBaseClimbRope {
  /** The variant's tag. */
  type: "rope";

  /** The rope's or pole's line: its site, +Y along it and upward. */
  line: IAutoMovieMotionFrameTargetSite;

  /** Metres climbed, other than 0; negative climbs down. */
  rise: number;

  /** Whether the feet lock on the line; true when absent. */
  feet?: boolean;
}
