import type { IAutoMovieVector3 } from "@automovie/interface";

/** A place of touch in the axes of the lower frame, and how it travels over both surfaces. */
export type IRoundDrift = IRoundPlace & (IRoundDriftKnown | IRoundDriftOpen);

/** The place itself. */
interface IRoundPlace {
  /** Where the upper surface touches, metres. */
  readonly place: IAutoMovieVector3;

  /** Unit normal there, from the lower surface to the upper one. */
  readonly up: IAutoMovieVector3;

  /** Velocity there of the material of the upper surface, metres a second. */
  readonly passes: IAutoMovieVector3;
}

/** The place travels at one speed over each surface. */
interface IRoundDriftKnown {
  /** Over the lower surface and over the upper one, metres a second. */
  readonly along: readonly [below: number, above: number];

  /** Metres a second by which each may be off at most beyond the rounding of the inputs. */
  readonly error: number;
}

/** No single speed belongs to the place. */
interface IRoundDriftOpen {
  readonly along: null;

  /** Why. */
  readonly reason: string;
}
