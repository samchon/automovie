import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFlightAsked } from "./IFlightAsked";
import type { IMoving } from "./IMoving";
import type { ITimed } from "./ITimed";
import { frameMotion } from "./frameMotion";
import { placeStarts } from "./placeStarts";
import { rigidFrame } from "./rigidFrame";

/**
 * Tell which speed is stated of a body that begins to fly.
 *
 * A body that begins to exist there moves as its start says. Any other one moves as the strongest
 * goal says that states a speed of its root at that moment, and is open without one.
 *
 * @param point Where the speed is asked, metres in the world.
 */
export function leavingSpeed(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, interval: { start } }: IFlightAsked,
  point: IAutoMovieVector3,
): IAutoMovieStagingResult<ILeaving> {
  const { passes, staging, schedule: { seconds } } = timed;
  const { from } = staging.bodies[body]!;
  if (seconds[from] === start) {
    const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts(
      { passes, staging },
    );
    if (!starts.success) return starts;
    const own: IAutoMovieResolvedPose.IBody | undefined = starts.value.bodies.find(
      (one) => one.body === body,
    );
    if (own?.velocity) {
      const { linear, angular } = own.velocity;
      return {
        success: true,
        value: {
          linear: shift(linear, angular, own.root.position, point),
          angular,
        },
      };
    }
  }
  const goals = staging.statements
    .flatMap(({ statement, frames, from: begin, rank }) => {
      if (
        statement.type !== "goal" || statement.aim.type !== "frame" || statement.aim.velocity === undefined
      )
        return [];
      const carrier: IAutoMovieResolvedFrameFixed | null = rigidFrame(frames[1]!);
      if (
        seconds[begin] !== start || carrier === null || carrier.body !== body || carrier.link !== 0
      )
        return [];
      return [{ frames, rank, velocity: statement.aim.velocity }];
    })
    .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity));
  const goal = goals[0];
  if (goal === undefined)
    return { success: true, value: { linear: null, angular: null } };
  const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
    timed,
    pieces,
    goal.frames.slice(0, 2),
    start,
    "right",
  );
  if (!read.success) return read;
  const [bearer, own] = read.value as [IMoving, IMoving];
  const outward = (one: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryQuaternion.rotateVector(
    bearer.at.rotation,
    one,
  );
  const { linear, angular } = goal.velocity;
  const turning: IAutoMovieVector3 | null = angular === undefined
    ? null
    : AutoMovieGeometryVector3.add(bearer.velocity.angular, outward(angular));
  if (linear === undefined)
    return { success: true, value: { linear: null, angular: turning } };
  const carried: IAutoMovieVector3 = shift(
    bearer.velocity.linear,
    bearer.velocity.angular,
    bearer.at.position,
    own.at.position,
  );
  const speed: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    carried,
    outward(linear),
  );
  return {
    success: true,
    value: {
      linear: turning === null
        ? speed
        : shift(speed, turning, own.at.position, point),
      angular: turning,
    },
  };
}

/** The speed of a body as it leaves, as far as something states it. */
interface ILeaving {
  /** Metres per second of the asked point in the world, or `null` when it is open. */
  readonly linear: IAutoMovieVector3 | null;

  /** Degrees per second in the world, or `null` when it is open. */
  readonly angular: IAutoMovieVector3 | null;
}

/** The speed of another point of a thing that turns. */
function shift(
  linear: IAutoMovieVector3,
  angular: IAutoMovieVector3,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieVector3 {
  const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(to, from);
  return AutoMovieGeometryVector3.addScaled(
    linear,
    AutoMovieGeometryVector3.cross(angular, arm),
    AutoMovieGeometryMath.radians(1),
  );
}
