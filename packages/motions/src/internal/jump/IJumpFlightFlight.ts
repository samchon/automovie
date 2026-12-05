import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A jump's ballistic flight of the centre of mass, the one point gravity alone
 * moves while airborne: from the apex height above take-off (0.06 hip heights
 * plus a tenth of the jump's length when absent, provisional, plus the climb to
 * a raised landing), the vertical take-off speed is `sqrt(2 g apex)`, the
 * flight time solves the centre's landing height, and the horizontal speed
 * covers its distance in that time, the closed form of a drag-free projectile
 * (`v = d / T - g T / 2`, as the engine's ballistic solvers).
 */

/**
 * The flight solved.
 */
export interface IJumpFlightFlight {
  /**
   * The apex above take-off, metres.
   */
  apex: number;

  /**
   * The vertical take-off speed, metres per second.
   */
  vy: number;

  /**
   * The flight's seconds.
   */
  T: number;

  /**
   * The centre's velocity at take-off, metres per second.
   */
  launch: IAutoMovieVector3;

  /**
   * The centre's velocity at touchdown, metres per second.
   */
  land: IAutoMovieVector3;
}
