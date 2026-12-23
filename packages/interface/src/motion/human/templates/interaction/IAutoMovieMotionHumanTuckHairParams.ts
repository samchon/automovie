import type { IAutoMovieMotionHumanArmPhrase } from "../../body/IAutoMovieMotionHumanArmPhrase";

/**
 * The acting hand and manner of an ear tuck. The right hand and neutral manner
 * are used when omitted. `both` sweeps each ear on the same clock. Register
 * `tuckHair` with the performance before authoring it by name.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanTuckHairParams = Pick<
  IAutoMovieMotionHumanArmPhrase.IParams,
  "hand" | "manner"
>;
