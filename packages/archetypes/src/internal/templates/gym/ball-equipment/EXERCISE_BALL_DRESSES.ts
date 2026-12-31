import type { IDetailForm } from "../detail-forms/IDetailForm";
import { halvedBall } from "./halvedBall";

/** The visible build of a ball to train with, by what fills it. */
export const EXERCISE_BALL_DRESSES = {
  /** Raised rings on both halves keep an inflated ball from slipping. */
  air: [[/^ball$/, halvedBall([
    [0, 0], [0.1305, 0.0086], [0.2588, 0.0341], [0.3827, 0.0761], [0.5, 0.134],
    [0.5993, 0.1993], [0.6112, 0.2034], [0.6183, 0.2139], [0.6986, 0.2844], [0.7099, 0.2901], [0.7156, 0.3014],
    [0.7861, 0.3817], [0.7966, 0.3888], [0.8007, 0.4007], [0.86, 0.4896], [0.8695, 0.498], [0.872, 0.5104],
    [0.9193, 0.6062], [0.9276, 0.6158], [0.9285, 0.6284], [0.9628, 0.7296], [0.9698, 0.7402], [0.969, 0.7528],
    [0.9914, 0.8695], [1, 1],
  ])]],
  /** Two channels on either half, moulded for the fingers. */
  solid: [[/^ball$/, halvedBall([
    [0, 0], [0.1305, 0.0086], [0.2588, 0.0341], [0.3827, 0.0761],
    [0.4827, 0.124], [0.4808, 0.1437], [0.5012, 0.1555], [0.5173, 0.144], [0.6088, 0.2066], [0.7071, 0.2929],
    [0.7934, 0.3912], [0.856, 0.4827], [0.8445, 0.4988], [0.8563, 0.5192], [0.876, 0.5173],
    [0.9239, 0.6173], [0.9659, 0.7412], [0.9914, 0.8695], [1, 1],
  ])]],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
