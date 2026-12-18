import type { IAutoMovieMotionHumanLook } from "../human/authoring/IAutoMovieMotionHumanLook";

/** Point an axis carried by a bone or a held prop at a target. */
export interface IAutoMovieMotionHumanPartAim<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "aim";

  /** The carried axis, the joints that may turn it and the target. */
  readonly props: Omit<IAutoMovieMotionHumanLook.IAim<Instant>, "phases">;
}
