import type { IAutoMovieGaitTable } from "@automovie/interface";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadruped } from "../AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedGait } from "../AutoMovieArchetypeQuadrupedGait";
import { QuadrupedRideAdmission } from "./QuadrupedRideAdmission";
import { prepareCollectedQuadrupedSpeed } from "./prepareCollectedQuadrupedSpeed";

/*
 * Clock continuation for strides already selected by the shared quadruped ride.
 * Requested speeds remain the ride's strict admission responsibility. This
 * owner distinguishes a virtual foot landing from a new locomotion request.
 */
export namespace QuadrupedRideClock {
  /*
   * The active trajectory interval and a reader for an already committed gait.
   */
  export interface IClock {
    /*
     * Trajectory start, film seconds, including its authored cue offset.
     */
    start: number;
    /*
     * Trajectory end, film seconds.
     */
    end: number;
    /*
     * The trajectory end on the hoof clock after removing stationary intervals.
     */
    movingEnd: number;
    /*
     * Remove elapsed stopped time from the film second.
     */
    movingAt: (t: number) => number;
    /*
     * Read the first film second at which the moving clock reaches a value.
     */
    filmAt: (t: number) => number;
    /*
     * Read timing context at a film second, holding the nearest trajectory
     * boundary. Spatial placement still reads the original plan at its original
     * second.
     */
    at: (t: number) => AutoMovieArchetypeTrajectory.IState;
    /*
     * Read an already committed gait's clock at a film second. Unsupported gaps
     * and speed-availability handover gaps remain refusals.
     */
    timing: Readonly<Record<AutoMovieArchetypeQuadrupedGait.Gait, ITimingReader>>;
  }

  /*
   * Prepare temporal boundary sampling and declared legacy clock continuation.
   *
   * A virtual previous/next landing can lie outside the trajectory. Only its clock
   * context uses the boundary state; its held spatial distance is still read
   * from the unmodified plan at the original landing second by the ride. A
   * selected stride may finish while the legacy Froude/mass/overlap law holds
   * it outside its own measured range. Its endpoint clock continues only while
   * the speed is supported by the immediately neighbouring gait across that
   * legacy edge. Declared speed-availability edges do not grant this rule.
   * Genuine zero-speed ramps keep the existing vMin²/(2a) distance bridge.
   * Parameter species: The ride's private selected table and species identity.
   * Parameter trajectory: The authored rates used only for genuine zero-speed ramps.
   * Parameter plan: The already admitted path and clock interval.
   * Parameter tempo: The animal's normalized declared timing-spread coordinate.
   * Parameter withers: The animal's withers height, metres.
   * Parameter holds: Explicit hoof-clock holds, such as a jump's flight and its
   * approach's stride adjustment, merged with the route pauses.
   * Returns: A prepared continuation reader; requested-speed admission is
   * unchanged.
   * Through strict timing when no declared
   * continuation supports the speed, or timing inputs are malformed.
   */
  export function create(
    species: AutoMovieArchetypeQuadruped.ISpecies,
    trajectory: AutoMovieArchetypeQuadruped.IRideTrajectory,
    plan: AutoMovieArchetypeTrajectory.IPlan,
    tempo: number,
    withers: number,
    holds: readonly IHold[] = [],
  ): IClock {
    const start: number = plan.when(0);
    const end: number = plan.when(plan.length);

    /*
     * Finite stopped windows paired by their original trajectory leg, then the
     * explicit hoof-clock holds.
     */
    const paused: IPause[] = [];
    if (
      trajectory.legs.some(
        (leg: AutoMovieArchetypeTrajectory.Leg): boolean => leg.pause !== undefined,
      )
    ) {
      // The second a plan names, the latest where it names one twice.
      const marked = (label: string): number | undefined => {
        for (let k: number = plan.instants.length - 1; k >= 0; --k)
          if (plan.instants[k]!.label === label)
            return plan.instants[k]!.time;
        return undefined;
      };
      trajectory.legs.forEach(
        (leg: AutoMovieArchetypeTrajectory.Leg, index: number): void => {
          if (leg.pause === undefined) return;
          const arrival: number | undefined = marked(`stop${index + 1}`);
          const departure: number | undefined = marked(`depart${index + 1}`);
          if (
            arrival === undefined ||
            departure === undefined ||
            departure <= arrival
          )
            throw new RangeError(
              "A quadruped pause requires admitted stop and departure events",
            );
          paused.push({
            start: arrival,
            duration: departure - arrival,
            over: departure - arrival,
            moving: 0,
          });
        },
      );
    }
    for (const hold of holds) {
      const over: number = hold.over ?? hold.duration;
      if (
        over <= 0 ||
        (hold.over === undefined
          ? hold.duration <= 0
          : hold.duration === 0 || hold.duration >= over)
      )
        throw new RangeError(
          "A hoof-clock hold needs a positive span, and a spread hold a clock that still runs",
        );
      paused.push({
        start: hold.start,
        duration: hold.duration,
        over,
        moving: 0,
      });
    }
    paused.sort((a: IPause, b: IPause): number => a.start - b.start);
    let held: number = 0;
    for (const pause of paused) {
      pause.moving = pause.start - held;
      held += pause.duration;
    }
    const order: readonly AutoMovieArchetypeQuadrupedGait.Gait[] =
      species.table.order;
    const ranges: readonly ICreateRange[] = order.map(
      (
        gait: AutoMovieArchetypeQuadrupedGait.Gait,
      ): { minimum: number; maximum: number } =>
        AutoMovieArchetypeQuadrupedGait.range(species, gait, withers),
    );
    function boundaries(pattern: RegExp): number[] {
      const distances: number[] = [];
      for (const instant of plan.instants) {
        if (!pattern.test(instant.label)) continue;
        const state: AutoMovieArchetypeTrajectory.IState = plan.at(instant.time);
        if (state.speed === 0) distances.push(state.distance);
      }
      return distances;
    }
    const departures: number[] = boundaries(/^depart\d*$/);
    const arrivals: number[] = boundaries(/^stop\d*$/);
    function at(t: number): AutoMovieArchetypeTrajectory.IState {
      return plan.at(Math.max(start, Math.min(end, t)));
    }
    function movingAt(t: number): number {
        let elapsed: number = 0;
        for (const pause of paused) {
          if (t <= pause.start) break;
          elapsed +=
            pause.duration * Math.min(1, (t - pause.start) / pause.over);
        }
        return t - elapsed;
    }
    function filmAt(t: number): number {
        let elapsed: number = 0;
        for (const pause of paused) {
          if (t <= pause.moving) break;
          // Inside a spread hold the hoof clock still runs, at (over ??duration) / over of the film's rate.
          const running: number = pause.over - pause.duration;
          if (t < pause.moving + running)
            return (
              t +
              elapsed +
              ((t - pause.moving) * pause.duration) / running
            );
          elapsed += pause.duration;
        }
        return t + elapsed;
    }

    function prepareOrRefuse<Result>(
      prepare: () => (speed: number) => Result,
    ): (speed: number) => Result {
      try {
        return prepare();
      } catch (error) {
        return (): never => { throw error; };
      }
    }
    function prepareGaitClock(
        gait: AutoMovieArchetypeQuadrupedGait.Gait,
      ): ITimingReader {
        const index: number = order.indexOf(gait);
        const unsupported: boolean =
          index < 0 && species.table.gaits[gait] === undefined;
        const limits: ICreateLimits | undefined = ranges[index];
        const slower: readonly ICreateBeyondItem[] = ranges.slice(0, index);
        const faster: readonly ICreateBeyondItem[] = ranges.slice(index + 1);
        const floor: number | undefined = ranges[0]?.minimum ?? limits?.minimum;
        const departureReach: number | undefined =
          limits === undefined || trajectory.acceleration === undefined
            ? undefined
            : limits.minimum ** 2 / (2 * trajectory.acceleration);
        const arrivalReach: number | undefined =
          limits === undefined || trajectory.deceleration === undefined
            ? undefined
            : limits.minimum ** 2 / (2 * trajectory.deceleration);
        const next: AutoMovieArchetypeQuadrupedGait.Gait | undefined = order[index + 1];
        const enter: IAutoMovieGaitTable.IChange | undefined =
          index < 0 ? undefined : species.table.gaits[gait]?.change;
        const leave: IAutoMovieGaitTable.IChange | undefined =
          next === undefined ? undefined : species.table.gaits[next]?.change;
        const timing = prepareOrRefuse(() =>
          AutoMovieArchetypeQuadrupedGait.prepareTiming(species, gait, tempo, withers),
        );
        const collect = unsupported || limits !== undefined
          ? undefined
          : prepareOrRefuse(() => prepareCollectedQuadrupedSpeed(species, gait, withers));
        return (t: number): AutoMovieArchetypeQuadrupedGait.ITiming => {
          const state: AutoMovieArchetypeTrajectory.IState = at(t);

          // Keep unsupported-gait refusals owned by the strict table reader.
          if (unsupported)
            return timing(state.speed);

          // A collected gait entered from its parent's speeds holds its fastest declared clock.
          if (limits === undefined)
            return timing(collect!(state.speed));
          let speed: number = state.speed;
          if (speed < limits.minimum) {
            const departing: boolean =
              departureReach !== undefined &&
              departures.some(
                (distance: number): boolean =>
                  state.distance >= distance &&
                  state.distance - distance <= departureReach,
              );
            const stopping: boolean =
              arrivalReach !== undefined &&
              arrivals.some(
                (distance: number): boolean =>
                  state.distance <= distance &&
                  distance - state.distance <= arrivalReach,
              );
            if (departing || stopping) speed = limits.minimum;
            // Below the slowest gait's slowest measured row and above zero, a horse still walks: the slowest gait keeps that row's cadence and shortens its stride, as the halt bridge above does, extended to any slow stretch (provisional; real horses walk slower than the measured rows). A stride caught in a faster gait when the speed falls below every gait's floor bridges to its own boundary, and its next footfall takes the slowest gait.
            const named: boolean =
              trajectory.legs[QuadrupedRideAdmission.legIndex(plan, state.distance)]
                ?.gait !== undefined;
            if (speed > 0 && speed < (floor ?? limits.minimum) && (index === 0 || !named))
              speed = limits.minimum;
          }
          if (index >= 0 && (speed < limits.minimum || speed > limits.maximum)) {
            const adjacent: number =
              speed < limits.minimum ? index - 1 : index + 1;
            // A stride keeps its gait to its next footfall: a speed that leaves the gait toward any gait beyond, even past the adjacent one within the stride, holds the gait's boundary clock until the next stride takes the gait the speed calls for.
            const beyond: readonly ICreateBeyondItem[] =
              speed < limits.minimum
                ? slower
                : faster;
            const neighbour: ICreateNeighbour | undefined =
              ranges[adjacent] === undefined
                ? undefined
                : beyond.find(
                    (range: { minimum: number; maximum: number }): boolean =>
                      speed >= range.minimum && speed <= range.maximum,
                  );
            const change: IAutoMovieGaitTable.IChange | undefined =
              speed < limits.minimum ? enter : leave;
            if (
              neighbour !== undefined &&
              change !== undefined &&
              change.type !== "speed" &&
              speed >= neighbour.minimum &&
              speed <= neighbour.maximum
            )
              speed = speed < limits.minimum ? limits.minimum : limits.maximum;
          }
          return timing(speed);
        };
    }
    const timing = Object.fromEntries(
      (Object.keys(AutoMovieArchetypeQuadrupedGait.BEATS) as AutoMovieArchetypeQuadrupedGait.Gait[])
        .map((gait) => [gait, prepareGaitClock(gait)]),
    ) as Record<AutoMovieArchetypeQuadrupedGait.Gait, ITimingReader>;
    return {
      start,
      end,
      movingEnd: end - held,
      movingAt,
      filmAt,
      at,
      timing,
    };
  }

  /** Read one committed gait's clock at a film second. */
  export type ITimingReader = (t: number) => AutoMovieArchetypeQuadrupedGait.ITiming;

  /*
   * An explicit interval in which the hoof clock stands still, or runs slower
   * or faster, while the trajectory keeps moving: a jump's flight, or an approach
   * whose strides lengthen or shorten to meet its takeoff.
   */
  export interface IHold {
    /*
     * Film second the hoof clock stops, or starts to run at its changed rate.
     */
    start: number;

    /*
     * Seconds the hoof clock falls behind the film over the hold; negative only
     * with `over`, where it runs ahead.
     */
    duration: number;

    /*
     * Film seconds the hold is spread over, the hoof clock running at (over
     * ??duration) / over of the film's rate; a full stop of `duration` when
     * absent.
     */
    over?: number;
  }

  /*
   * One admitted hoof-clock window and its start on the moving clock.
   */
  interface IPause {
    /*
     * Film second the window starts.
     */
    start: number;
    /*
     * Seconds the hoof clock falls behind over it.
     */
    duration: number;
    /*
     * Film seconds it lasts.
     */
    over: number;
    /*
     * Its start on the moving clock.
     */
    moving: number;
  }

  interface ICreateRange {
    minimum: number;
    maximum: number;
  }

  interface ICreateLimits {
    minimum: number;
    maximum: number;
  }

  interface ICreateBeyondItem {
    minimum: number;
    maximum: number;
  }

  interface ICreateNeighbour {
    minimum: number;
    maximum: number;
  }
}
