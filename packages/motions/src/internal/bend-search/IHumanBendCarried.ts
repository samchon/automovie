import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** The position and heading that carry a resting limb hint. */
export type IHumanBendCarried = Pick<IAutoMovieMotionHumanPosture, "root" | "yaw"> &
  Partial<Pick<IAutoMovieMotionHumanPosture, "pitch" | "roll">>;
