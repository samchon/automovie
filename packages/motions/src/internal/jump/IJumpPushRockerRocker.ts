import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IJumpPushPhase } from "./IJumpPushPhase";

/**
 * The rocker's pivots, contacts and pitch.
 */
export interface IJumpPushRockerRocker {
  /**
   * When the foot comes flat, push seconds; zero for a foot entered flat.
   */
  lowered: number;

  /**
   * The foot about its heel at a pitch, while it comes flat.
   */
  heelAt: ((
  pitch: number,
  contact?: IAutoMovieVector3,
) => IAutoMovieMotionHumanFoot.IPlacement) | undefined;

  /**
   * The foot about its toes' joint at a pitch.
   */
  ballAt: (
  pitch: number,
  contact?: IAutoMovieVector3,
) => IAutoMovieMotionHumanFoot.IPlacement;

  /**
   * The heel's contact offset, while the foot comes flat.
   */
  heelContact: IAutoMovieVector3 | undefined;

  /**
   * The toes' joint's contact offset.
   */
  ballContact: IAutoMovieVector3;

  /**
   * The take-off foot's pitch at a push sample.
   * Parameter phase: The push sample.
   * Returns: The pitch, degrees.
   */
  pitchAt: (
    phase: IJumpPushPhase,
  ) => number;
}
