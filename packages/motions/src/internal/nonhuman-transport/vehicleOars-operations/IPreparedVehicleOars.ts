import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";

/*
 * Oars swept through World Rowing's stroke cycle (2015 media guide glossary,
 * p. 12): the catch puts the blade in the water, the drive pulls it from the
 * catch to the finish, the finish takes it out and the recovery carries it
 * clear back to the catch.
 *
 * The boat covers `stroke` metres a stroke, so the stroke's phase is the
 * distance over it and the stroke rate is `60 v / stroke` strokes a minute.
 * The drive takes the rhythm's share of the cycle at that rate (Kleshnev, ISBS
 * 1996, p. 321). The sweep eases from the catch to the finish through the
 * drive and back through the recovery on the minimum-jerk share (Flash and
 * Hogan 1985), so the oar is still at each end.
 *
 * The blade's depth follows the sweep, as rowing biomechanics measures it by
 * gate angle: it enters over the catch slip, is held covered at its working
 * depth through the drive, the depth held until the extraction (Rowing
 * Canada, Canadian Rowing Model Technique, 2020,
 * https://rowingcanada.org/uploads/2020/11/Canadian-Rowing-Model-Technique_FINAL.pdf),
 * and leaves over the release slip. Through the recovery it rises clear over
 * as much sweep as it left the water over, travels back clear, and comes down
 * to the surface over the last catch slip before the catch. Feathering oars
 * turn flat as the blade rises after the extraction and square again as it
 * comes down for the catch, so the blade enters square (Rowing stroke,
 * https://en.wikipedia.org/wiki/Rowing_stroke: the handle turns the blade flat
 * as it leaves the water, and square again before the catch). Each
 * minimum-jerk share is still at its ends. Each whole stroke of distance is a
 * catch.
 */
/** Prepared oars. */
export interface IPreparedVehicleOars<Link extends string> {
  /** The sweep and lift links' values at a trajectory state, degrees. */
  travels(
    state: IAutoMovieMotionTrajectory.IState,
  ): Partial<Record<Link, number>>;

  /** The stroke's cycle, named `stroke`. */
  cycle: IAutoMovieMotionCycle;

  /** Catches `catch<k>` and certified constant-speed extractions `extract<k>`. */
  instants: IAutoMovieMotionEntityPlan.IInstant[];
}
