import type { AutoMovieHumanSide, IAutoMovieMotionFrameTargetProportional } from "@automovie/interface";

/** How a wind instrument is held to the mouth. */
export interface IWindHold {
  /** The site at the lips. */
  readonly mouthpiece: string;

  /** The hand that carries the instrument. */
  readonly holder: AutoMovieHumanSide;

  /** Where the mouthpiece's +Y and +Z point, +Z ahead of the player and +X to the left. */
  readonly facing: IAutoMovieMotionFrameTargetProportional.IFacing;

  /** The keys under the other hand; a trumpet's valves are named by the score. */
  readonly keys?: string;
}
