import {
  AutoMovieCoreMotionCycle,
  AutoMovieCoreMotionProfile,
} from "@automovie/core";
import type {
  IAutoMovieAngleRange,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionProfile,
} from "@automovie/interface";

import type { MovementResult } from "../MovementResult";
import { locateMovementFindings } from "../locateMovementFindings";
import { refuseMovement } from "../refuseMovement";
import type { IMovementMove } from "./IMovementMove";
import type { IMovementTravel } from "./IMovementTravel";
import { prepareMovementReach } from "./prepareMovementReach";
import type { IMovementRig } from "./prepareMovementRig";
import { readProfilePassing } from "./readProfilePassing";

/** One joint's profile and what its move publishes. */
export interface IProfileTravel {
  /** The moved link. */
  readonly link: string;

  /** How its value moves, in seconds after `offset`. */
  readonly profile: IAutoMovieMotionProfile;

  /** The film second of the profile's second zero; 0 when absent. */
  readonly offset?: number;

  /** The film second the drive lets go of a free joint; none when absent. */
  readonly release?: number;

  /** A value whose first passing is a cue; none when absent. */
  readonly passing?: {
    /** The value, in the joint's unit. */
    readonly value: number;

    /** The cue. */
    readonly cue: string;

    /** Whether a value that is never passed is refused. */
    readonly required: boolean;
  };

  /** The cue of its start; none when absent. */
  readonly begin?: string;

  /** The cue of its settling or release; none when absent. */
  readonly finish?: string;
}

/**
 * Move one joint on a closed-form profile.
 *
 * Every profile is `AutoMovieCoreMotionProfile`'s: the minimum-jerk quintic
 * (Flash and Hogan 1985), the trapezoid and the double-S (Biagiotti and
 * Melchiorri 2008, section 3.4), the critically damped closer, the rigid
 * pendulum (DLMF 22.19) and the even brake. A released joint keeps the rate it
 * had, as Newton's first law gives a wheel without bearing friction.
 *
 * @param travel The link, its profile and its cues.
 * @param path Where the movement declares it.
 * @param rig The moved entity's joints.
 * @returns The move and its cues, or a finding for the link, for a profile its
 *   kernel refuses, or for a release or a required passing outside the move.
 */
export function prepareProfileTravel(
  travel: IProfileTravel,
  path: string,
  rig: IMovementRig,
): MovementResult<IMovementTravel> {
  const { link, profile, offset = 0, release, passing }: IProfileTravel = travel;
  const joint = rig.joint(
    link,
    release === undefined
      ? ["revolute", "continuous", "prismatic"]
      : ["continuous"],
    `${path}.link`,
  );
  if (!joint.success) return joint;
  const location: IMovementRig["location"] = {
    ...rig.location,
    filmTime: offset + profile.start,
  };
  const pendulum:
    | ReturnType<typeof AutoMovieCoreMotionProfile.prepare> & {
        readonly value: AutoMovieCoreMotionProfile.IPendulumPlan | null;
      }
    | undefined =
    profile.type === "pendulum"
      ? AutoMovieCoreMotionProfile.prepare(profile)
      : undefined;
  const prepared: ReturnType<typeof AutoMovieCoreMotionProfile.prepare> =
    locateMovementFindings(
      pendulum ?? AutoMovieCoreMotionProfile.prepare(profile),
      `${path}.profile`,
      location,
    );
  if (!prepared.success) return prepared;
  const plan: IAutoMovieMotionProfile.IPlan = prepared.value;
  const period: number | undefined = pendulum?.value?.period;
  const start: number = plan.start + offset;
  const end: number = plan.end + offset;
  if (release !== undefined && !(release >= start && release <= end))
    return refuseMovement(
      {
        kind: "temporal",
        path: `${path}.release`,
        value: release,
        feasible: { kind: "range", minimum: start, maximum: end, unit: "s" },
        expected: "a film second within the driven move",
        reason: "The drive lets go outside its own move.",
        fix: "Release the joint while it is driven.",
        location,
      },
      null,
    );

  const free: IAutoMovieMotionProfile.IState | undefined =
    release === undefined ? undefined : plan.at(release - offset);
  const settled: number = readProfilePassing.settled(plan, period) + offset;
  const move: IMovementMove = {
    link,
    path,
    start,
    end: release === undefined ? end : Infinity,
    settled: release ?? settled,
    at: (t: number): number =>
      free === undefined || t < release! ? plan.at(t - offset).value : turnOn(t),
    reach: (from: number, to: number): IAutoMovieAngleRange =>
      release === undefined || to <= release
        ? driven(from, to)
        : prepareMovementReach.hull([
            turnOn(Math.max(from, release)),
            turnOn(to),
            ...(from < release ? Object.values(driven(from, release)) : []),
          ]),
  };

  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
  if (travel.begin !== undefined)
    instants.push({ name: travel.begin, time: start });
  if (passing !== undefined) {
    const time: number =
      readProfilePassing(plan, period)(passing.value) + offset;
    if (time !== Infinity) instants.push({ name: passing.cue, time });
    else if (passing.required)
      return refuseMovement(
        {
          kind: "range",
          path: `${path}.${passing.cue}`,
          value: passing.value,
          expected: "a value the move passes",
          reason: `${link} never reaches ${passing.value}.`,
          fix: "Ask for a value within the move, or drive the joint farther.",
          location,
        },
        null,
      );
  }
  const last: number = release ?? end;
  if (travel.finish !== undefined && last !== Infinity)
    instants.push({ name: travel.finish, time: last });

  const cycles: IAutoMovieMotionCycle[] = [];
  if (period !== undefined) {
    const cycle: ReturnType<typeof AutoMovieCoreMotionCycle.prepareFromTime> =
      locateMovementFindings(
        AutoMovieCoreMotionCycle.prepareFromTime({
          name: `swing:${link}`,
          start,
          frequency: 1 / period,
        }),
        `${path}.profile`,
        location,
      );
    if (!cycle.success) return cycle;
    cycles.push(cycle.value);
  }
  return { ...prepared, value: { moves: [move], instants, cycles } };

  /** The free turn after the release; a still joint stays. */
  function turnOn(t: number): number {
    return free!.rate === 0 ? free!.value : free!.value + free!.rate * (t - release!);
  }

  /**
   * The values the drive passes through. Every profile moves one way, and a
   * libration turns back after each half period.
   */
  function driven(from: number, to: number): IAutoMovieAngleRange {
    const at = (t: number): number => plan.at(t - offset).value;
    if (period === undefined) return prepareMovementReach(at, start, settled)(from, to);
    const first: number = Math.max(from, start);
    const last: number = Math.max(to, start);
    const turns: number[] = [];
    // A whole period passes both turns.
    const opening: number =
      last - first >= period ? 0 : Math.ceil((2 * (first - start)) / period);
    const closing: number =
      last - first >= period ? 1 : Math.floor((2 * (last - start)) / period);
    for (let k: number = opening; k <= closing; ++k) turns.push(start + (k * period) / 2);
    return prepareMovementReach.hull(
      [...(last - first >= period ? [] : [first, last]), ...turns].map(at),
    );
  }
}
