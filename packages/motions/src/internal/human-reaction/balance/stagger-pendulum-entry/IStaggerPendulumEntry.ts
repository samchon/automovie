import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootSole } from "../../../foot-support/prepareHumanFootSole";

/*
 * The entry geometry a stagger's pendulum starts from (`StaggerPendulum`),
 * prepared once from the body and the entry alone.
 */
/**
 * The entry geometry a pendulum starts from.
 */
export interface IStaggerPendulumEntry {
  /**
   * The pendulum's eigenfrequency, radians per second (`staggerBounds.omega`).
   */
  readonly w: number;

  /**
   * The entry's centre of mass, world metres.
   */
  readonly centre: IAutoMovieVector3;

  /**
   * The entry's root, world metres.
   */
  readonly root: IAutoMovieVector3;

  /**
   * The entry's heading's forward unit, world.
   */
  readonly forward: IAutoMovieVector3;

  /**
   * The entry's heading's unit across, to the body's left.
   */
  readonly across: IAutoMovieVector3;

  /**
   * The feet as the entry stands them.
   */
  readonly entered: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanFoot.IPlacement
  >;

  /**
   * The narrowest the feet stand, ankle to ankle across the heading, side by
   * side with their outlines touching.
   */
  readonly width: number;

  /**
   * A sole's length along the heading.
   */
  readonly length: number;

  /**
   * The centre of mass's shift per sine of the trunk's pitch and roll on the
   * entry's feet, metres (`staggerKnots.bending`).
   */
  readonly bend: Record<"pitch" | "roll", IAutoMovieVector3>;

  /**
   * Each side's sole, read at a foot placement.
   */
  readonly soles: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanFootSole>
  >;

  /** Each entry sole placed against the floor in world metres. */
  readonly outlines: Readonly<Record<AutoMovieHumanSide, readonly IAutoMovieVector3[]>>;
}
