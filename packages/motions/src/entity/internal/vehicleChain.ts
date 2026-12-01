import { AutoMovieEngineMotionCycle } from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieJoint,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieVehicle,
} from "@automovie/interface";

import { monotoneInverse } from "./monotoneInverse";
import { vehicleRoll } from "./vehicleRoll";
import { vehicleWheels } from "./vehicleWheels";
import type { IVehiclePark } from "./IVehiclePark";
import type { IVehicleWindow } from "./IVehicleWindow";
import { findVehicleCrossings } from "./findVehicleCrossings";
import { findVehicleStretchesAbove } from "./findVehicleStretchesAbove";
import { mergeVehicleWindows } from "./mergeVehicleWindows";
import { readVehicleParkOffset } from "./readVehicleParkOffset";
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

    /* The crank's value at a film second, degrees. */
    crank(seconds: number): number;

    /* The crank's cycle, named `crank`. */
    cycle: IAutoMovieMotionCycle;

    /* The top dead centres, shifts, coasts and corner freewheels. */
    instants: IAutoMovieMotionEntityPlan.IInstant[];
  }

  /*
   * Prepare a chain drive.
   *
   * @param lean The vehicle's lean at a film second, degrees, positive to the
   *   left.
   */
  export function prepare<Link extends string>(
    entity: IAutoMovieEntity<Link>,
    chain: IAutoMovieVehicle.IChain<Link>,
    wheels: readonly IAutoMovieVehicle.IWheel<Link>[],
    rolled: vehicleWheels.IPrepared<Link>,
    coasts: readonly IAutoMovieMotionVehicleDrive.ICoast[],
    trajectory: IAutoMovieMotionTrajectory.IPlan,
    cadence: number,
    lean: (seconds: number) => number,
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
    function roll(seconds: number): number {
      return rolled.roll(chain.driven, seconds);
    }
    function speed(seconds: number): number {
      return rolled.rate(chain.driven, seconds);
    }

    // The stretches the crank stands still: authored coasts, then corners
    // leaned at or past the strike angle, each parking the outside pedal down.
    const windows: IVehicleWindow[] = coasts.map(
      (coast: IAutoMovieMotionVehicleDrive.ICoast): IVehicleWindow => ({
        from: trajectory.when(coast.from),
        to: trajectory.when(coast.to),
        target: null,
      }),
    );
    if (chain.strike !== undefined) {
      const strike: number = chain.strike;
      for (const [from, to] of findVehicleStretchesAbove(
        (seconds: number): number => Math.abs(lean(seconds)) - strike,
        edges,
      )) {
        // Leaned left, the right pedal is outside: it is down at whole turns.
        const left: boolean = lean((from + to) / 2) > 0;
        windows.push({ from, to, target: left ? 0 : 180 });
      }
    }
    // The roll at each coast or corner boundary is fixed. Keep it ready for
    // crank sampling and for the inverse searches that locate its instants.
    const still: IStill[] = mergeVehicleWindows(windows)
      .map((window: IVehicleWindow): IStill => {
        const startRoll: number = roll(window.from);
        return { ...window, startRoll, distance: roll(window.to) - startRoll };
      });
    function stopped(seconds: number): boolean {
      return still.some(
        (window: IVehicleWindow): boolean =>
          seconds > window.from && seconds < window.to,
      );
    }
    function pedalled(seconds: number): number {
      const current: number = roll(seconds);
      let total: number = current;
      for (const window of still)
        if (seconds > window.from)
          total -=
            seconds < window.to ? current - window.startRoll : window.distance;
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
    function gear(velocity: number): number {
      let index: number = 0;
      while (index < thresholds.length && velocity >= thresholds[index]!)
        ++index;
      return index;
    }
    const shifts: number[] = thresholds.flatMap((level: number): number[] =>
      findVehicleCrossings(
        (seconds: number): number => speed(seconds) - level,
        edges,
      ),
    );
    shifts.sort((a: number, b: number): number => a - b);
    const segments: ISegment[] = [];
    let base: number = 0;
    let at: number = pedalled(start);
    for (const [i, from] of [start, ...shifts].entries()) {
      const to: number = shifts[i] ?? end;
      const middle: number = (from + to) / 2;
      const development: number = developments[gear(speed(middle))]!;
      segments.push({ from, development, base, at });
      const endRoll: number = pedalled(to);
      base += (endRoll - at) / development;
      at = endRoll;
    }
    function turns(seconds: number): number {
      const time: number = Math.min(end, Math.max(start, seconds));
      let segment: ISegment = segments[0]!;
      for (const each of segments) if (time >= each.from) segment = each;
      return segment.base + (pedalled(time) - segment.at) / segment.development;
    }

    // Park the outside pedal down for each corner the crank stops in.
    const parks: IVehiclePark[] = [];
    let previous: number = start;
    for (const window of still) {
      if (window.target !== null) {
        const before: number =
          360 * turns(window.from) + readVehicleParkOffset(parks, window.from);
        const delta: number = wrapVehicleAngle(window.target - before);
        const goal: number = 360 * (turns(window.from) - 1);
        const from: number = Math.max(
          previous,
          goal <= 0
            ? start
            : monotoneInverse(
                (seconds: number): number => 360 * turns(seconds),
                start,
                window.from,
                goal,
              ),
        );
        parks.push({ from, to: window.from, delta });
      }
      previous = window.to;
    }
    function crank(seconds: number): number {
      return 360 * turns(seconds) + readVehicleParkOffset(parks, seconds);
    }

    const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
    const whole: number = crank(end);
    for (let k: number = 1; 180 * k <= whole; ++k)
      instants.push({
        name: k % 2 === 0 ? "leftTopDeadCentre" : "rightTopDeadCentre",
        seconds: monotoneInverse(crank, start, end, 180 * k),
      });
    shifts.forEach((seconds: number, i: number): void => {
      if (!stopped(seconds)) instants.push({ name: `shift${i + 1}`, seconds });
    });
    for (const window of windows)
      instants.push(
        {
          name: window.target === null ? "coastStart" : "cornerStart",
          seconds: window.from,
        },
        {
          name: window.target === null ? "coastEnd" : "cornerEnd",
          seconds: window.to,
        },
      );
    return {
      link: chain.crank,
      crank: (seconds: number): number =>
        vehicleWheels.travel(joint, crank(seconds)),
      cycle: AutoMovieEngineMotionCycle.fromTurns({
        name: "crank",
        turns: (seconds: number): number => crank(seconds) / 360,
        period: (seconds: number): number => {
          if (stopped(seconds)) return Infinity;
          const velocity: number = speed(seconds);
          return velocity === 0
            ? Infinity
            : developments[gear(velocity)]! / velocity;
        },
        when: (cycles: number): number =>
          monotoneInverse(crank, start, end, cycles * 360),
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
  from: number;
  development: number;
  /* Crank turns at its start. */
  base: number;
  /* Pedalled roll at its start. */
  at: number;
}
