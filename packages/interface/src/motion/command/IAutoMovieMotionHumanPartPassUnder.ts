import type { IAutoMovieMotionHumanDuck } from "../human/templates/locomotion/IAutoMovieMotionHumanDuck";

/** Keep the head clear below an overhead edge while the body passes it. */
export interface IAutoMovieMotionHumanPartPassUnder<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "passUnder";

  /** The edge, the kept gap and the interval under it. */
  readonly props: Omit<IAutoMovieMotionHumanDuck.IUnder<Instant>, "phases">;
}
