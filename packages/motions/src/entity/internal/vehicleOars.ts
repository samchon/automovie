import {
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieSpeedProfile,
  IAutoMovieVehicle,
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
export namespace vehicleOars {
  /* Prepared oars. */
  export interface IPrepared<Link extends string> {
    /* The sweep and lift links' values at a trajectory state, degrees. */
    travels(
      state: IAutoMovieMotionTrajectory.IState,
    ): Partial<Record<Link, number>>;

    /* The stroke's cycle, named `stroke`. */
    cycle: IAutoMovieMotionCycle;

    /* Catches `catch<k>` and certified constant-speed extractions `extract<k>`. */
    instants: IAutoMovieMotionEntityPlan.IInstant[];
  }

  /*
   * Prepare oars on a trajectory.
   */
  export function prepare<Link extends string>(
    oars: IAutoMovieVehicle.IOars<Link>,
    trajectory: IAutoMovieMotionTrajectory.IPlan,
  ): IPrepared<Link> {
    const arc: number = oars.catch + oars.finish;
    const drivePart: (rate: number) => number = prepareRhythm(oars.rhythm);
    const catchRatio: (angle: number) => number = prepareSlip(oars.slip.catch);
    const finishRatio: (angle: number) => number = prepareSlip(
      oars.slip.finish,
    );
    const { share }: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
    > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
    const phases: readonly IAutoMovieSpeedProfile.IPhase[] =
      trajectory.profile?.phases ?? [];
    let phase: number = 0;
    let previous: number = trajectory.knots[0]!;
    for (let k: number = 1; k * oars.stroke <= trajectory.length; ++k) {
      const time: number = trajectory.when(k * oars.stroke);
      while (phase < phases.length && phases[phase]!.end <= previous) ++phase;
      const level: IAutoMovieSpeedProfile.IPhase | undefined = phases[phase];
      // On a level speed phase, distance and time have the same share of a
      // stroke. The drive ends at the existing rhythm's sweep reversal.
      if (
        level !== undefined &&
        level.acceleration === 0 &&
        level.speed > 0 &&
        level.start <= previous &&
        time <= level.end
      ) {
        const drive: number = drivePart((60 * level.speed) / oars.stroke);
        const extraction: number = previous + (time - previous) * drive;
        if (previous < extraction && extraction < time)
          instants.push({ name: `extract${k - 1}`, time: extraction });
      }
      instants.push({ name: `catch${k}`, time });
      previous = time;
    }
    return {
      travels: (
        state: IAutoMovieMotionTrajectory.IState,
      ): Partial<Record<Link, number>> => {
        const turns: number = state.distance / oars.stroke;
        const p: number = turns - Math.floor(turns);
        const drive: number = drivePart((60 * state.speed) / oars.stroke);
        const driving: boolean = p < drive;
        const sweep: number = driving
          ? oars.catch - arc * share(p / drive)
          : -oars.finish + arc * share((p - drive) / (1 - drive));
        // The sweep turned since the catch and still to turn to the finish:
        // the entry and the extraction on the drive, the rise and the descent
        // on the recovery.
        const sinceCatch: number = catchRatio(oars.catch - sweep);
        const sinceFinish: number = finishRatio(sweep + oars.finish);
        const covered: number = Math.min(share(sinceCatch), share(sinceFinish));
        const lift: number = driving
          ? oars.touch * (1 - covered)
          : oars.touch + (oars.clear - oars.touch) * covered;
        const travels: Partial<Record<Link, number>> = {};
        for (const link of oars.sweep) travels[link] = sweep;
        for (const link of oars.lift) travels[link] = lift;
        const feathered: number = driving
          ? 0
          : (oars.feathered ?? 90) * covered;
        for (const link of oars.feather ?? []) travels[link] = feathered;
        return travels;
      },
      cycle: AutoMovieEngineMotionCycle.prepareFromTurns({
        name: "stroke",
        turns: (t: number): number => trajectory.at(t).distance / oars.stroke,
        period: (t: number): number => {
          const speed: number = trajectory.at(t).speed;
          return speed === 0 ? Infinity : oars.stroke / speed;
        },
        when: (turns: number): number => {
          const distance: number = turns * oars.stroke;
          return distance > trajectory.length ? Infinity : trajectory.when(distance);
        },
      }),
      instants,
    };
  }
}

/*
 * Prepare the drive's ratio of a stroke at a stroke rate, the rate held inside
 * the rhythm's measured range.
 */
function prepareRhythm(
  table: IAutoMovieVehicle.IRhythm,
): (rate: number) => number {
  return (rate: number): number => {
    const held: number = Math.min(
      Math.max(rate, table.minimum),
      table.maximum,
    );
    return table.slope * held + table.intercept;
  };
}

/*
 * Prepare a sweep as a ratio of a slip, held in [0, 1].
 */
function prepareSlip(slip: number): (angle: number) => number {
  return (angle: number): number => Math.min(1, Math.max(0, angle / slip));
}
