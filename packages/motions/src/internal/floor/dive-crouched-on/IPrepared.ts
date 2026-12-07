import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ShapeReader as DiveShapeReader } from "../../body-kinematics/dive/ShapeReader";

/**
 * What `dive.plan` prepared for its `crouchedOn`.
 */
export interface IPrepared {
  /**
   * The `shape` `dive.plan` prepared.
   */
  shape: DiveShapeReader;

  /**
   * The `ankleMid` `dive.plan` prepared.
   */
  ankleMid: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieVector3;

  /**
   * The `ankles` `dive.plan` prepared.
   */
  ankles: IAutoMovieVector3;

  /**
   * The `stature` `dive.plan` prepared.
   */
  stature: number;

  /**
   * Where the entry posture plants the feet.
   */
  plant: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;

  /**
   * The `body` `dive.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;
}
