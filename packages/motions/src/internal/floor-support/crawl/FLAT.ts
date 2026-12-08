import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";

/**
 * Side-only flat clinical shapes are immutable inputs to both palm writers.
 */
export const FLAT: Readonly<
  Record<AutoMovieHumanSide, IAutoMovieMotionHumanPosture["joints"]>
> = {
  left: HumanHandShape("left", "flat"),
  right: HumanHandShape("right", "flat"),
};
