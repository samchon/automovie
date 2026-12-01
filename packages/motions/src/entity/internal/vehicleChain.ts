import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionCycle,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieJoint,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieVehicle,
} from "@automovie/interface";

import { prepareMonotoneInverse } from "./monotoneInverse";
import { vehicleRoll } from "./vehicleRoll";
import { vehicleWheels } from "./vehicleWheels";
import type { IVehiclePark } from "./IVehiclePark";
import type { IVehicleWindow } from "./IVehicleWindow";
import { findVehicleCrossings } from "./findVehicleCrossings";
import { findVehicleStretchesAbove } from "./findVehicleStretchesAbove";
import { mergeVehicleWindows } from "./mergeVehicleWindows";
import { prepareVehicleParkOffset } from "./readVehicleParkOffset";
import { wrapVehicleAngle } from "./wrapVehicleAngle";

/*
 * A pedalled chain drive as a rider works it: the crank's angle, its cycle,
 * its top dead centres, the gear shifts and the freewheeling stretches.
 *
 * One turn of the crank rolls the driven wheel one development, its
 * circumference times the chainring's teeth over the sprocket's. The rider
 * shifts to the gear whose cadence at the wheel's speed lies nearest the
 * preferred cadence, nearest in ratio: the gear changes where the speed
 * crosses the geometric mean of two adjacent gears' preferred speeds. The
 * crank stops while the bicycle freewheels: through an authored coast, and
 * through a corner leaned at or past the pedal's strike angle, where road
 * cycling coaching has the rider coast with the outside pedal down and resume
 * on the exit (Cycling Weekly, Bike handling techniques: cornering,
 * https://cyclingweekly.com/fitness/training/bike-handling-techniques-improve-cornering-148960).
 * The rider times the
 * last revolution before such a corner so the outside pedal arrives at the
 * bottom: the crank gains or loses less than half a turn over that
 * revolution on a minimum-jerk share, which keeps it turning forward. A ride
 * under a chain is admitted only forward, so the roll never decreases. The
 * left arm is up at whole turns and the right at half turns: the top dead
 * centres.
 */
export namespace vehicleChain {
  /* A prepared chain drive. */
  export interface IPrepared<Link extends string> {
    /* The crank's link. */
    link: Link;

    /* The crank's value at a time, degrees. */
    crank(t: number): number;

    /* The crank's cycle, named `crank`. */
    cycle: IAutoMovieMotionCycle;

    /* The top dead centres, shifts, coasts and corner freewheels. */
    instants: IAutoMovieMotionEntityPlan.IInstant[];
  }

  /*
   * Prepare a chain drive.
   *
   * @param lean The vehicle's lean at a time, degrees, positive to the left.
   */
  export function prepare<Link extends string>(
    entity: IAutoMovieEntity<Link>,
    chain: IAutoMovieVehicle.IChain<Link>,
    wheels: readonly IAutoMovieVehicle.IWheel<Link>[],
    rolled: vehicleWheels.IPrepared<Link>,
    coasts: readonly IAutoMovieMotionVehicleDrive.ICoast[],
    trajectory: IAutoMovieMotionTrajectory.IPlan,
    cadence: number,
    lean: (t: number) => number,
  ): IPrepared<Link> {
    const driven: IAutoMovieVehicle.IWheel<Link> = wheels.find(
      (wheel: IAutoMovieVehicle.IWheel<Link>): boolean =>
        wheel.spin === chain.driven,
    )!;
    const developments: number[] = chain.gears
      .map(
        (gear: IAutoMovieVehicle.IGear): number =>
          (2 * Math.PI * driven.radius * gear.chainring) / gear.sprocket,
      )
      .sort((a: number, b: number): number => a - b);
    const joint: IAutoMovieJoint = entity.rig.bones.find(
      (bone: IAutoMovieEntity<Link>["rig"]["bones"][number]): boolean =>
        bone.bone === chain.crank,
    )!.joint;
    const start: number = trajectory.knots[0]!;
    const end: number = trajectory.knots.at(-1)!;
    const edges: number[] = vehicleRoll.grid(trajectory.knots);
    const roll: (t: number) => number = rolled.prepareRoll(chain.driven);
    const speed: (t: number) => number = rolled.prepareRate(chain.driven);

    // The stretches the crank stands still: authored coasts, then corners
    // leaned at or past the strike angle, each parking the outside pedal down.
    const windows: IVehicleWindow[] = coasts.map(
      (coast: IAutoMovieMotionVehicleDrive.ICoast): IVehicleWindow => ({
        start: trajectory.when(coast.from),
        end: trajectory.when(coast.to),
        target: null,
      }),
    );
    if (chain.strike !== undefined) {
      const strike: number = chain.strike;
      for (const stretch of findVehicleStretchesAbove(
        (t: number): number => Math.abs(lean(t)) - strike,
        edges,
      )) {
        // Leaned left, the right pedal is outside: it is down at whole turns.
        const left: boolean = lean((stretch.start + stretch.end) / 2) > 0;
        windows.push({
          start: stretch.start,
          end: stretch.end,
          target: left ? 0 : 180,
        });
      }
    }
    // The roll at each coast or corner boundary is fixed. Keep it ready for
    // crank sampling and for the inverse searches that locate its instants.
    const still: IStill[] = mergeVehicleWindows(windows)
      .map((window: IVehicleWindow): IStill => {
        const startRoll: number = roll(window.start);
        return { ...window, startRoll, distance: roll(window.end) - startRoll };
      });
    // The stretches are sorted and disjoint, so the ones a time has entered
    // (`start <= t`) are the first `entered(t)` of them, and one holds `t`
    // while `t < end`.
    function entered(t: number): number {
      return AutoMovieEngineKeyframeSearch.firstAfter(
        still.length,
        (index: number): number => still[index]!.start,
        t,
      );
    }
    function stopped(t: number): boolean {
      const count: number = entered(t);
      return count > 0 && t < still[count - 1]!.end;
    }
    function pedalled(t: number): number {
      const current: number = roll(t);
      let total: number = current;
      const count: number = entered(t);
      for (let i: number = 0; i < count; ++i) {
        const window: IStill = still[i]!;
        total -= t < window.end ? current - window.startRoll : window.distance;
      }
      return total;
    }

    // Gear segments: the gear changes where the wheel's speed crosses the
    // geometric mean of adjacent gears' preferred speeds.
    const thresholds: number[] = developments
      .slice(1)
      .map(
        (development: number, i: number): number =>
          (cadence / 60) * Math.sqrt(development * developments[i]!),
      );
    // The gear a wheel speed is in: the thresholds it has reached.
    function gear(velocity: number): number {
      return AutoMovieEngineKeyframeSearch.firstAfter(
        thresholds.length,
        (index: number): number => thresholds[index]!,
        velocity,
      );
    }
    const shifts: number[] = thresholds.flatMap((level: number): number[] =>
      findVehicleCrossings((t: number): number => speed(t) - level, edges),
    );
    shifts.sort((a: number, b: number): number => a - b);
    const segments: ISegment[] = [];
    let base: number = 0;
    let at: number = pedalled(start);
    for (const [i, segmentStart] of [start, ...shifts].entries()) {
      const segmentEnd: number = shifts[i] ?? end;
      const middle: number = (segmentStart + segmentEnd) / 2;
      const development: number = developments[gear(speed(middle))]!;
      segments.push({ start: segmentStart, development, base, at });
      const endRoll: number = pedalled(segmentEnd);
      base += (endRoll - at) / development;
      at = endRoll;
    }
    function turns(t: number): number {
      const clamped: number = Math.min(end, Math.max(start, t));
      const segment: ISegment =
        segments[
          AutoMovieEngineKeyframeSearch.firstAfter(
            segments.length,
            (index: number): number => segments[index]!.start,
            clamped,
          ) - 1
        ]!;
      return (
        segment.base + (pedalled(clamped) - segment.at) / segment.development
      );
    }

    // Park the outside pedal down for each corner the crank stops in. Each
    // park reads the parks of the corners before it.
    const parks: IVehiclePark[] = [];
    let previous: number = start;
    for (const window of still) {
      if (window.target !== null) {
        const before: number =
          360 * turns(window.start) +
          prepareVehicleParkOffset(parks)(window.start);
        const delta: number = wrapVehicleAngle(window.target - before);
        const goal: number = 360 * (turns(window.start) - 1);
        const parkStart: number = Math.max(
          previous,
          goal <= 0
            ? start
            : prepareMonotoneInverse(
                (t: number): number => 360 * turns(t),
                start,
                window.start,
              )(goal),
        );
        parks.push({ start: parkStart, end: window.start, delta });
      }
      previous = window.end;
    }
    const parked: (t: number) => number = prepareVehicleParkOffset(parks);
    function crank(t: number): number {
      return 360 * turns(t) + parked(t);
    }

    const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
    const crankWhen: (value: number) => number = prepareMonotoneInverse(
      crank,
      start,
      end,
    );
    const whole: number = crank(end);
    for (let k: number = 1; 180 * k <= whole; ++k)
      instants.push({
        name: k % 2 === 0 ? "leftTopDeadCentre" : "rightTopDeadCentre",
        seconds: crankWhen(180 * k),
      });
    shifts.forEach((time: number, i: number): void => {
      if (!stopped(time))
        instants.push({ name: `shift${i + 1}`, seconds: time });
    });
    for (const window of windows)
      instants.push(
        {
          name: window.target === null ? "coastStart" : "cornerStart",
          seconds: window.start,
        },
        {
          name: window.target === null ? "coastEnd" : "cornerEnd",
          seconds: window.end,
        },
      );
    const travel: (degrees: number) => number =
      vehicleWheels.prepareTravel(joint);
    return {
      link: chain.crank,
      crank: (t: number): number => travel(crank(t)),
      cycle: AutoMovieEngineMotionCycle.fromTurns({
        name: "crank",
        turns: (t: number): number => crank(t) / 360,
        period: (t: number): number => {
          if (stopped(t)) return Infinity;
          const velocity: number = speed(t);
          return velocity === 0
            ? Infinity
            : developments[gear(velocity)]! / velocity;
        },
        when: (cycles: number): number => crankWhen(cycles * 360),
      }),
      instants,
    };
  }
}

/* Wheel roll at the start of and across a stretch without pedalling. */
interface IStill extends IVehicleWindow {
  startRoll: number;
  distance: number;
}

/* A stretch pedalled in one gear. */
interface ISegment {
  start: number;
  development: number;
  /* Crank turns at its start. */
  base: number;
  /* Pedalled roll at its start. */
  at: number;
}
