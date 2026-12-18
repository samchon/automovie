import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionTravelLever,
  IAutoMovieMotionTravelRecoil,
  IAutoMovieMotionTravelTrack,
} from "@automovie/interface";

import type { MovementResult } from "../MovementResult";
import { refuseMovement } from "../refuseMovement";
import type { IMovementTravel } from "./IMovementTravel";
import type { IMovementRig } from "./IMovementRig";
import type { IProfileTravel } from "./IProfileTravel";
import { prepareProfileTravel } from "./prepareProfileTravel";

/**
 * Drive one joint: by a declared profile, by the fall of a weighted beam, or by
 * the momentum of what leaves it.
 *
 * A falling beam is Core's rigid pendulum (DLMF 22.19) about its axle. Its
 * moment sums each load's and the beam's own at their distances, as Bullet's
 * `btCompoundShape::calculatePrincipalAxisTransform` sums its children's. A
 * recoiling mass starts with the momentum of the shot (Newton's third law) and
 * brakes evenly over its travel.
 *
 * @param travel The drive.
 * @param path Where the movement declares it.
 * @param rig The moved entity's joints.
 * @param instants The cues published before this travel.
 * @returns The move and its cues, or the finding of the drive.
 */
export function prepareDriveTravel(
  travel:
    | IAutoMovieMotionTravelLever
    | IAutoMovieMotionTravelRecoil
    | IAutoMovieMotionTravelTrack,
  path: string,
  rig: IMovementRig,
  instants: readonly IAutoMovieMotionEntityPlan.IInstant[],
): MovementResult<IMovementTravel> {
  switch (travel.type) {
    case "track": {
      const { after = 0 }: IAutoMovieMotionTravelTrack = travel;
      const offset: number | undefined =
        typeof after === "number"
          ? after
          : instants.find(({ name }): boolean => name === after)?.time;
      if (offset === undefined)
        return refuseMovement(
          {
            kind: "temporal",
            path: `${path}.after`,
            value: after,
            feasible: {
              kind: "alternatives",
              values: instants.map(({ name }): string => name),
            },
            expected: "a cue published before this travel",
            reason: `No earlier travel publishes ${after}.`,
            fix: "Name an earlier travel's cue, or list that travel first.",
            location: rig.location,
          },
          null,
        );
      return prepareProfileTravel(
        {
          link: travel.link,
          profile: travel.profile,
          offset,
          ...(travel.release === undefined ? {} : { release: travel.release }),
          ...(travel.launch === undefined
            ? {}
            : {
                passing: {
                  value: travel.launch,
                  cue: `launch:${travel.link}`,
                  required: false,
                },
              }),
          ...(travel.begin === undefined ? {} : { begin: travel.begin }),
          ...(travel.finish === undefined ? {} : { finish: travel.finish }),
        },
        path,
        rig,
      );
    }
    case "lever":
      return prepareProfileTravel(fall(travel), path, rig);
    case "recoil":
      return prepareProfileTravel(
        {
          link: travel.link,
          profile: {
            type: "braked",
            from: 0,
            to: travel.travel,
            start: travel.start,
            rate: (travel.shot.mass * travel.shot.speed) / travel.mass,
          },
          begin: "fire",
          finish: "recoilEnd",
        },
        path,
        rig,
      );
  }
}

/** The beam with its two loads as one body on its axle. */
function fall(travel: IAutoMovieMotionTravelLever): IProfileTravel {
  const { link, start, long, short, mass, cocked, release }: IAutoMovieMotionTravelLever =
    travel;
  const total: number = mass + long.load + short.load;
  /** Mass times distance from the axle, positive on the long arm. */
  const balance: number =
    (mass * (long.length - short.length)) / 2 +
    long.load * long.length -
    short.load * short.length;
  return {
    link,
    profile: {
      type: "pendulum",
      release: -cocked,
      start,
      pendulum: {
        // A uniform beam turning about a point along it, with a load at each end.
        moment:
          (mass * (long.length ** 3 + short.length ** 3)) /
            (3 * (long.length + short.length)) +
          long.load * long.length ** 2 +
          short.load * short.length ** 2,
        mass: total,
        arm: Math.abs(balance) / total,
        // The heavy arm hangs straight down.
        rest: balance < 0 ? 90 : -90,
      },
    },
    begin: "release",
    passing: { value: release, cue: "launch", required: true },
  };
}
