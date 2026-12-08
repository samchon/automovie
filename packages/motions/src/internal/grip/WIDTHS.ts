import type {
  AutoMovieAffordanceKind,
  IAutoMovieMotionHumanDefault,
} from "@automovie/interface";

/**
 * The defaults key of the width a mechanism's affordance is grasped across, by
 * affordance kind.
 */
export const WIDTHS: Readonly<
  Partial<Record<AutoMovieAffordanceKind, IAutoMovieMotionHumanDefault.Key>>
> = {
  button: "grip.width.button",
  trigger: "grip.width.button",
  pedal: "grip.width.button",
  knob: "grip.width.knob",
  crank: "grip.width.knob",
  wheel: "grip.width.knob",
  slider: "grip.width.slider",
  hinge: "grip.width.hinge",
};
