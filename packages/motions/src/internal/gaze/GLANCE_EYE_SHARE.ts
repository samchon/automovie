import { AutoMovieMotionHumanDefaults } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";

/**
 * How far an aversion turns the eyes, radians: the eye-in-head eccentricity
 * under which the head stays put. A conversation is a film-wide gaze layer
 * with no action occurrence to override or report a default in.
 */
export const GLANCE_EYE_SHARE: number =
  ((AutoMovieMotionHumanDefaults.ENTRIES["gaze.eyeShare"].value as number) *
    Math.PI) /
  180;
