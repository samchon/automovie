import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

/** A gap between two surfaces, with the turn that brings the body through it. */
export interface ITravelGap {
  /** Halfway between both surfaces. */
  readonly middle: IAutoMovieVector3;

  /** The level way through, either way along it. */
  readonly axis: IAutoMovieVector3;

  /** The least degrees that the trunk turns from the way, 0 where it faces its way. */
  readonly turn: number;

  /** Metres from the middle, either way along the axis, in which the body is between the surfaces. */
  readonly along: number;

  /** Metres from the middle to each surface. */
  readonly half: number;

  /** Metres that the body may stray to either side. */
  readonly spare: number;

  /** The shoulder that goes first. The one that needs the smaller turn when absent. */
  readonly lead?: AutoMovieHumanSide;
}
