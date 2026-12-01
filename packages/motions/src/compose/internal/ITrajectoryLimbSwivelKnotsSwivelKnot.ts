import type {
  AutoMovieHumanLimb,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

/*
 * The limbs' swivels and branches at one knot.
 */
export interface ITrajectoryLimbSwivelKnotsSwivelKnot {
  /*
   * The second, from the plan's start.
   */
  seconds: number;

  /*
   * Each fitted limb's seed.
   */
  seeds: Readonly<Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>>;

  /*
   * The text of the posture the knot was fitted on, while its trajectory is laid.
   */
  text?: string;

  /*
   * The traced limbs the plan writes a goal for at this second; unknown for
   * the entered knot.
   */
  held?: readonly AutoMovieHumanLimb[];

  /*
   * Every other limb's seed the knot's resolve reported (a leg on its goal),
   * which the next knot continues and no second between knots reads; none for
   * the entered knot.
   */
  fits?: Readonly<Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>>;
}
