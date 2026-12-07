import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Where a jump comes down, at the height of what it lands on (the floor's 0, a
 * box's top, a step's): both feet flat on footprints at the destination, at the
 * body's rest separation and turned out by the stance angle, and the root's
 * three places of the landing: stood upright as the standing law places a root
 * over those feet, touched down 0.03 hip heights below that and back of the
 * feet by the flight's capture offset (jump: its speed over the pendulum
 * frequency, so the extrapolated centre lands over the feet), and absorbed 0.12
 * below it.
 */

/**
 * The landing's places.
 */
export interface IJumpLandingLanding {
  /**
   * Each foot flat on its footprint, world metres.
   */
  feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;

  /**
   * The root at touchdown, world metres.
   */
  touched: IAutoMovieVector3;

  /**
   * The root absorbed, world metres.
   */
  absorbed: IAutoMovieVector3;

  /**
   * The root stood upright, world metres.
   */
  stood: IAutoMovieVector3;
}
