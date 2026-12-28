import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { placeStarts } from "../frame-moving/placeStarts";
import { rigidFrame } from "../frame-moving/rigidFrame";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import type { ITimed } from "../leg-solving/ITimed";
import { assumeError } from "../staging-reading/assumeError";
import type { IFlightAsked } from "./IFlightAsked";

/**
 * Tell which speed is stated of a body that begins to fly.
 *
 * A body that begins there moves as its start says. Otherwise each speed follows the strongest
 * goal that states it. A turning alone leaves the linear speed open to another goal.
 *
 * @param point Where the speed is asked, metres in the world.
 */
export function leavingSpeed(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, interval: { start } }: IFlightAsked,
  point: IAutoMovieVector3,
): IAutoMovieStagingResult<ILeaving> {
  const { passes, staging, reads, schedule: { seconds } } = timed;
  const resolvedBody = staging.bodies[body]!;
  const { from } = resolvedBody;
  if (resolvedBody.start !== null && seconds[from] === start) {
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
  let travel: ISpeed | undefined;
  let turn: ISpeed | undefined;
  const candidates: Iterable<number> = resolvedBody.fixed
    ? staging.statements.keys()
    : reads.bodies[body]!.root;
  for (const number of candidates) {
    const { statement, frames, from: begin, rank } = staging.statements[number]!;
    if (
      seconds[begin] !== start || statement.type !== "goal" ||
      statement.aim.type !== "frame" || statement.aim.velocity === undefined
    )
      continue;
    const carrier: IAutoMovieResolvedFrameFixed | null = rigidFrame(frames[1]!);
    if (carrier?.body !== body || carrier.link !== 0) continue;
    const { linear, angular }: typeof statement.aim.velocity = statement.aim.velocity;
    const order: number = rank ?? Infinity;
    if (linear !== undefined && (travel === undefined || order < travel.order))
      travel =
        { number, frames, order, value: linear, allowance: statement.aim.speedTolerance };
    if (angular !== undefined && (turn === undefined || order < turn.order))
      turn =
        { number, frames, order, value: angular, allowance: statement.aim.turnTolerance };
  }
  if (travel === undefined && turn === undefined)
    return { success: true, value: { linear: null, angular: null } };
  const frames: IAutoMovieResolvedFrame[] = travel?.frames.slice(0, 2) ?? [];
  const axis: number = turn !== undefined && turn.frames !== travel?.frames
    ? frames.push(turn.frames[0]!) - 1
    : 0;
  const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
    timed,
    pieces,
    frames,
    start,
    "right",
  );
  if (!read.success) return read;
  const turning: IAutoMovieVector3 | null = turn === undefined
    ? null
    : AutoMovieGeometryVector3.add(
        read.value[axis]!.velocity.angular,
        AutoMovieGeometryQuaternion.rotateVector(
          read.value[axis]!.at.rotation,
          turn.value,
        ),
      );
  const turned: Pick<ILeaving, "angular" | "turnTolerance" | "turnGoal"> = {
    angular: turning,
    ...(turn && { turnGoal: turn.number, turnTolerance: turn.allowance ?? assumeError([turn.value], staging.staging.tolerance.angle) }),
  };
  if (travel === undefined)
    return { success: true, value: { linear: null, ...turned } };
  const [bearer, own]: [IMoving, IMoving] = read.value as [IMoving, IMoving];
  const carried: IAutoMovieVector3 = shift(
    bearer.velocity.linear,
    bearer.velocity.angular,
    bearer.at.position,
    own.at.position,
  );
  const speed: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    carried,
    AutoMovieGeometryQuaternion.rotateVector(bearer.at.rotation, travel.value),
  );
  return {
    success: true,
    value: {
      linear: turning === null
        ? speed
        : shift(speed, turning, own.at.position, point),
      ...turned,
      travelGoal: travel.number,
      speedTolerance: travel.allowance ?? assumeError([travel.value], staging.staging.tolerance.distance),
    },
  };
}

/** One speed in the reference frame of the goal that states it. */
interface ISpeed {
  readonly number: number;
  readonly frames: IAutoMovieResolvedStatement["frames"];
  readonly order: number;
  readonly value: IAutoMovieVector3;
  readonly allowance?: number | undefined;
}

/** The speed of a body as it leaves, as far as something states it. */
interface ILeaving {
  /** The goals that state each component, absent for a start or a later destination. */
  readonly travelGoal?: number;
  readonly turnGoal?: number;

  /** Metres per second of the asked point in the world, or `null` when it is open. */
  readonly linear: IAutoMovieVector3 | null;

  /** Greatest error of the stated linear speed in metres per second. */
  readonly speedTolerance?: number;

  /** Degrees per second in the world, or `null` when it is open. */
  readonly angular: IAutoMovieVector3 | null;

  /** Greatest error of the stated turning speed in degrees per second. */
  readonly turnTolerance?: number;
}

/** The speed of another point of a thing that turns. */
function shift(
  linear: IAutoMovieVector3,
  angular: IAutoMovieVector3,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieVector3 {
  return speedOfPoint(
    { linear, angular },
    AutoMovieGeometryVector3.subtract(to, from),
  );
}
