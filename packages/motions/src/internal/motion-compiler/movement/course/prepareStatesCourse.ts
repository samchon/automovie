import {
  AutoMovieCoreGravity,
  AutoMovieCoreMotionAttitude,
  AutoMovieCoreMotionOrbit,
  AutoMovieCoreMotionRotorcraft,
  AutoMovieCoreVector3,
  type IAutoMovieCoreMotionPlan,
} from "@automovie/core";
import type {
  IAutoMovieErrorLocation,
  IAutoMovieMotionCourseStates,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionTravelRate,
  IAutoMovieMotionTravelRotors,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementError } from "../MovementError";
import type { MovementResult } from "../MovementResult";
import { refuseMovement } from "../refuseMovement";
import { bindCoursePlan } from "./bindCoursePlan";

/**
 * Bring a powered body through its stated states.
 *
 * The stated pull and figures select the closed form that has them all:
 *
 * - Rotors under uniform gravity fly Mellinger and Kumar's flat outputs
 *   through `AutoMovieCoreMotionRotorcraft.prepare` (Drake, `quadrotor_plant.cc`).
 * - A pitched descent under uniform gravity follows its keys through
 *   `AutoMovieCoreMotionRotorcraft.autorotate` (FAA-H-8083-21B, chapter 11).
 * - Two moving states under uniform gravity burn Klumpp's quadratic thrust
 *   through `AutoMovieCoreMotionOrbit.land` (NASA NTRS 19740044219).
 * - A target's orbital pull coasts and closes by Clohessy and Wiltshire through
 *   `AutoMovieCoreMotionOrbit.dock` (NASA NTRS 20080012645).
 * - Two attitudes at one place turn about the eigenaxis through
 *   `AutoMovieCoreMotionAttitude.prepareSlew` (Wie 2008, section 7.3).
 *
 * @param course The states, the pull and the limits.
 * @param subject The moved entity's id, for the findings.
 * @param rotors The rotors that carry the body; none when absent.
 * @param shaft The single shaft whose keyed rate the descent shows.
 * @returns The root's motion, the kernel's findings, or a refusal of states
 *   that none of these methods takes.
 */
export function prepareStatesCourse(
  course: IAutoMovieMotionCourseStates,
  subject: string | undefined,
  rotors?: IAutoMovieMotionTravelRotors,
  shaft?: IAutoMovieMotionTravelRate,
): MovementResult<IMovementRoot> {
  const { states, pull, limits = {} }: IAutoMovieMotionCourseStates = course;
  const offset: number = course.start ?? 0;
  const first: IAutoMovieMotionCourseStates.IState = states[0]!;
  const last: IAutoMovieMotionCourseStates.IState = states.at(-1)!;
  const location: IAutoMovieErrorLocation = {
    ...(subject === undefined ? {} : { subject }),
    filmTime: offset + (first.time ?? 0),
    point: first.position,
  };
  const missing: number = states.findIndex(
    ({ time }, index: number): boolean =>
      time === undefined && index < states.length - 1,
  );
  if (missing >= 0)
    return refuse(
      `states[${missing}].time`,
      undefined,
      "a second for every state before the last",
      "Only the last state can be reached as soon as the limits allow.",
      "Give the state its second.",
    );

  if (pull?.type === "uniform" && rotors !== undefined)
    return bindCoursePlan(
      AutoMovieCoreMotionRotorcraft.prepare({
        waypoints: states.map(
          ({ time, position, heading, velocity }): AutoMovieCoreMotionRotorcraft.IWaypoint => ({
            time: time!,
            position,
            ...(heading === undefined ? {} : { heading }),
            ...(velocity === undefined ? {} : { velocity }),
          }),
        ),
        mass: rotors.mass,
        inertia: rotors.inertia,
        rotors: rotors.rotors,
        tilt: limits.tilt ?? Infinity,
      }),
      location,
      offset,
      (plan: AutoMovieCoreMotionRotorcraft.IPlan): Partial<IMovementRoot> => ({
        blades: (t: number): number[] => plan.turns(t - offset),
      }),
    );

  if (pull?.type === "uniform" && states.some(({ pitch }) => pitch !== undefined))
    return descend();

  if (pull?.type === "uniform") {
    const { minimum, maximum, tilt }: IAutoMovieMotionCourseStates.ILimits = limits;
    if (
      states.length !== 2 ||
      first.velocity === undefined ||
      last.velocity === undefined ||
      last.time === undefined ||
      last.velocity.x !== 0 ||
      last.velocity.z !== 0 ||
      minimum === undefined ||
      maximum === undefined ||
      tilt === undefined
    )
      return refuse(
        "states",
        states.length,
        "an entry and a touchdown with their seconds and velocities, and the thrust and tilt limits",
        "The quadratic thrust law joins one moving state to one vertical touchdown.",
        "Give both states a second and a velocity, end in a vertical sink, and state the least and greatest thrust and the tilt.",
      );
    return bindCoursePlan(
      AutoMovieCoreMotionOrbit.land({
        from: { position: first.position, velocity: first.velocity },
        start: first.time!,
        pad: last.position,
        touchdown: last.time,
        sink: -last.velocity.y,
        minimum,
        maximum,
        tilt,
        gravity: pull.gravity ?? AutoMovieCoreGravity.STANDARD,
      }),
      location,
      offset,
    );
  }

  if (pull?.type === "orbital") {
    const entry: IAutoMovieMotionCourseStates.IState | undefined = states[1];
    if (
      states.length !== 3 ||
      first.velocity === undefined ||
      entry?.approach === undefined ||
      last.approach === undefined ||
      last.time === undefined ||
      last.approach.distance !== 0 ||
      !AutoMovieCoreVector3.equals(entry.position, last.position)
    )
      return refuse(
        "states",
        states.length,
        "a departure, a corridor entry and a contact on one approach axis",
        "The orbital approach coasts to a corridor and closes straight along it.",
        "Give the departure's velocity, then the corridor and the contact as approaches to one port.",
      );
    return bindCoursePlan(
      AutoMovieCoreMotionOrbit.dock({
        rate: pull.rate,
        from: { position: first.position, velocity: first.velocity },
        port: last.position,
        axis: last.approach.axis,
        corridor: entry.approach.distance,
        contact: last.approach.speed,
        start: first.time!,
        corridorTime: entry.time!,
        end: last.time,
        ...(first.rotation === undefined ? {} : { attitude: first.rotation }),
      }),
      location,
      offset,
    );
  }

  const { rate, acceleration, jerk }: IAutoMovieMotionCourseStates.ILimits = limits;
  if (
    states.length !== 2 ||
    first.rotation === undefined ||
    last.rotation === undefined ||
    rate === undefined ||
    acceleration === undefined ||
    jerk === undefined ||
    !AutoMovieCoreVector3.equals(first.position, last.position)
  )
    return refuse(
      "states",
      states.length,
      "two attitudes at one place with the turning speed, acceleration and jerk limits",
      "Without a pull the body turns in place between two attitudes.",
      "Keep both states at one place, give each its rotation and state the turning limits.",
    );
  const slew: ReturnType<typeof AutoMovieCoreMotionAttitude.prepareSlew> =
    AutoMovieCoreMotionAttitude.prepareSlew({
      from: first.rotation,
      to: last.rotation,
      start: first.time!,
      rate,
      acceleration,
      jerk,
    });
  return bindCoursePlan(
    slew.success ? { ...slew, value: hold(slew.value) } : slew,
    location,
    offset,
  );

  /** Follow the keyed descent, whose markers are the keys themselves. */
  function descend(): MovementResult<IMovementRoot> {
    const [, flare, cushion, touchdown]: readonly IAutoMovieMotionCourseStates.IState[] =
      states;
    const speeds: readonly IAutoMovieMotionTravelRate.IKey[] = shaft?.keys ?? [];
    const keyed: AutoMovieCoreMotionRotorcraft.IAutorotationKey[] = states.flatMap(
      (
        { time, position, velocity, pitch, heading },
        index: number,
      ): AutoMovieCoreMotionRotorcraft.IAutorotationKey[] =>
        velocity === undefined ||
        pitch === undefined ||
        time === undefined ||
        heading !== first.heading
          ? []
          : [{ time, position, velocity, pitch, speed: speeds[index]?.rate ?? 0 }],
    );
    if (
      keyed.length !== 4 ||
      flare === undefined ||
      cushion === undefined ||
      touchdown === undefined
    )
      return refuse(
        "states",
        states.length,
        "an entry, a flare, a cushion and a touchdown with one heading",
        "A pitched descent under gravity follows four complete keys.",
        "Give each of the four keys its second, velocity and pitch, and keep one heading.",
      );
    const ground: number = touchdown.position.y;
    return bindCoursePlan(
      AutoMovieCoreMotionRotorcraft.autorotate({
        ...keyed[0]!,
        ground,
        spin: "counterclockwise",
        heading: first.heading ?? 0,
        flare: flare.position.y - ground,
        sink: -keyed[3]!.velocity.y,
        keys: [keyed[1]!, keyed[2]!, keyed[3]!],
      }),
      location,
      offset,
    );
  }

  function hold(
    turn: AutoMovieCoreMotionAttitude.ISlewPlan,
  ): IAutoMovieCoreMotionPlan {
    return {
      start: turn.start,
      end: turn.end,
      instants: [
        { label: "slewStart", time: turn.start },
        { label: "slewEnd", time: turn.end },
      ],
      at: (t: number): IAutoMovieMotionFrameSample => {
        const state: AutoMovieCoreMotionAttitude.IState = turn.at(t);
        return {
          transform: { position: { ...first.position }, rotation: state.rotation },
          velocity: AutoMovieCoreVector3.create(),
          angularVelocity: state.angularVelocity,
          acceleration: AutoMovieCoreVector3.create(),
        };
      },
    };
  }

  function refuse(
    axis: string,
    value: unknown,
    expected: string,
    reason: string,
    fix: string,
  ): IAutoMovieResult.IFailure<null, MovementError> {
    return refuseMovement(
      { kind: "type", path: `$input.course.${axis}`, value, expected, reason, fix, location },
      null,
    );
  }
}
