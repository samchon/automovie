import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMotionSampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { IMovementSource } from "./IMovementSource";
import type { IRelationSide } from "./IRelationSide";
import { changesDuring } from "./changesDuring";
import { listMovementKnots } from "./listMovementKnots";
import { placeRelationSide } from "./placeRelationSide";
import { prepareBodyPlacing } from "./prepareBodyPlacing";
import { refuseMass } from "./refuseMass";

/**
 * Follow a frame that turns by cubics through its places and velocities.
 *
 * Each stretch between two knots of the curves above it is cut into equal pieces no longer than the
 * greatest step between two readings. A cubic with the values and rates of both ends misses by at most
 * `h^4 / 384` times the fourth rate, which is 3e-5 m for a point that goes round at one metre from
 * its axis with 10 radians in a second.
 *
 * The attitude is `q(t) q(from)*`, and the place is what that turn about the origin of the
 * world leaves over. So a corner at `x` goes to `attitude * x + place`.
 *
 * @param turns Whether the contact turns with the frame, or only shifts with its origin.
 */
export function fitContactWay(
  producer: string,
  source: IMovementSource,
  interval: IAutoMovieMotionInterval,
  second: number,
  { body, bodies, frame }: IRelationSide,
  turns: boolean = true,
): IAutoMovieStagingResult<IAutoMovieResolvedPieces | null> {
  const { staging, pieces } = source;
  const read = (
    stretch: IAutoMovieMotionInterval,
    at: number,
  ): IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced> =>
    placeRelationSide(
      producer,
      source,
      frame,
      prepareBodyPlacing(producer, staging, pieces, stretch, at, true).now,
      at,
    );

  const from: IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced> = read(
    interval,
    second,
  );
  if (!from.success) return from;
  const { position: origin, rotation }: IAutoMovieRigidTransform = from.value.at;
  const back: IAutoMovieQuaternion = Q.inverse(rotation);

  const times: number[] = [interval.start];
  const rows: number[] = [];
  let last: IAutoMovieQuaternion = Q.identity();
  const knots: readonly number[] = listMovementKnots(
    staging,
    pieces,
    Int32Array.from(bodies),
    [],
    interval,
  );
  for (const [index, end] of knots.slice(1).entries()) {
    const stretch: IAutoMovieMotionInterval = { start: knots[index]!, end };
    const length: number = end - stretch.start;
    const parts: number = Math.max(1, Math.ceil(length / AutoMovieGeometryMotionSampling.FRAME_STEP));

    let before: readonly (readonly number[])[] | null = null;
    for (let part: number = 0; part <= parts; ++part) {
      const at: number = part === parts
        ? end
        : stretch.start + (length * part) / parts;
      const placed: IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced> = read(
        stretch,
        at,
      );
      if (!placed.success) return placed;
      if (!placed.value.velocity)
        return refuseMass(producer, "missing", null, "The velocity of what bears", `What bears the bodies${body < 0 ? "" : ` on ${staging.bodies[body]!.id}`} has no velocity at ${at} s.`, "Give the movement of every body that places it.");
      const { at: { position, rotation: turned }, velocity: { linear, angular } } = placed.value;
      const turn: IAutoMovieQuaternion = turns
        ? Q.multiply(turned, back)
        : Q.identity();
      if (Q.dot(turn, last) < 0)
        for (
        const name of
        ["x", "y", "z", "w"] as const
      )
        turn[name] =
        -turn[name];
      last = turn;
      const speed: Vector = turns
        ? V.scale(angular, 1 / Rotation.RAD2DEG)
        : { x: 0, y: 0, z: 0 };
      const change: IAutoMovieQuaternion = Q.multiply(
        { x: speed.x / 2, y: speed.y / 2, z: speed.z / 2, w: 0 },
        turn,
      );
      const arm: Vector = Q.rotateVector(turn, origin);
      const place: Vector = V.subtract(position, arm);
      const pace: Vector = V.subtract(linear, V.cross(speed, arm));
      const now: readonly (readonly number[])[] = [
        [place.x, place.y, place.z, turn.x, turn.y, turn.z, turn.w],
        [pace.x, pace.y, pace.z, change.x, change.y, change.z, change.w],
      ];
      if (before) {
        const piece: Float64Array = new Float64Array(4 * WIDTH);
        for (let row: number = 0; row < WIDTH; ++row)
          Cubic.writeCubicPiece(piece, 4 * row, at - times.at(-1)!, before[0]![row]!, before[1]![row]!, now[0]![row]!, now[1]![row]!);
        times.push(at);
        rows.push(...piece);
      }
      before = now;
    }
  }

  const seconds: Float64Array = Float64Array.from(times);
  const take = (
    kind: "place" | "attitude",
    width: 3 | 4,
    first: number,
  ): IAutoMovieStagedCurve => ({
    kind,
    width,
    times: seconds,
    coefficients: Float64Array.from(
      rows.filter((_, index) => {
        const row: number = Math.floor(index / 4) % WIDTH;
        return row >= first && row < first + width;
      }),
    ),
  });
  const attitude: IAutoMovieStagedCurve = take("attitude", 4, 3);
  const place: IAutoMovieStagedCurve = take("place", 3, 0);
  if (!turns && !changesDuring(place, interval))
    return { success: true, value: null };
  return {
    success: true,
    value: {
      body,
      interval,
      holder: -1,
      coordinates: [],
      still: new Float64Array(),
      place,
      attitude: turns && changesDuring(attitude, interval) ? attitude : null,
    },
  };
}

/** Three numbers of the place and four of the attitude, against the second at which a contact was read. */
const WIDTH: number = 7;
