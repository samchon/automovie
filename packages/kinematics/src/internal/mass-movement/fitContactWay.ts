import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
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
  IAutoMovieTolerance,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsFrameVariation } from "../../services/AutoMovieKinematicsFrameVariation";
import type { StagedFinding } from "../staged-answers/StagedFinding";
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
 * Between two knots of the curves above it, a cubic with the values and rates of both ends
 * misses by at most `h^4 / 384` times the fourth rate. The bounds of the frame give that
 * rate, so the number of equal pieces follows directly and no piece is tried. A stretch without
 * such a bound gets sixty pieces in a second, and a warning says that nothing proves how close
 * they come.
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
  corners: readonly Vector[],
  tolerance: Pick<IAutoMovieTolerance, "distance" | "angle">,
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
    );

  const from: IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced> = read(
    interval,
    second,
  );
  if (!from.success) return from;
  const { position: origin, rotation }: IAutoMovieRigidTransform = from.value.at;
  const back: IAutoMovieQuaternion = Q.inverse(rotation);
  const far: number = Math.max(...corners.map(V.length));

  const times: number[] = [interval.start];
  const rows: number[] = [];
  const warnings: StagedFinding[] = [];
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
    const bound: IAutoMovieStagingResult<AutoMovieKinematicsFrameVariation.IVariation> =
      AutoMovieKinematicsFrameVariation.bound({
        staging,
        pieces,
        interval: stretch,
        in: null,
        frame,
      });
    const length: number = end - stretch.start;
    const needed: number = !bound.success
      ? Infinity
      : turns
        ? countParts(bound.value, length, V.length(origin), far, tolerance)
        : Math.max(
            1,
            Math.ceil(
              length * Math.sqrt(Math.sqrt(bound.value.place[3]! / 384 / tolerance.distance)),
            ),
          );
    const parts: number = needed < Infinity
      ? needed
      : Math.max(1, Math.ceil(length * PACE));
    if (!(needed < Infinity))
      warnings.push({ ...refuseMass(producer, "unsupported", null, "A bearer whose fourth rate has a bound", `What bears the bodies on ${staging.bodies[body]!.id} moves between ${stretch.start} and ${end} s without a known bound of its rates. It is followed by ${PACE} pieces in a second.`, "Name a frame that joints carry.").errors[0]!, severity: "warning" });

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
        return refuseMass(producer, "missing", null, "The velocity of what bears", `What bears the bodies on ${staging.bodies[body]!.id} has no velocity at ${at} s.`, "Give the movement of every body that places it.");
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
  const beside = warnings.length ? { warnings } : {};
  if (!turns && !changesDuring(place, interval))
    return { success: true, value: null, ...beside };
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
    ...beside,
  };
}

/** Three numbers of the place and four of the attitude, against the second at which a contact was read. */
const WIDTH: number = 7;

/** Pieces in a second of a way whose fourth rate has no bound, two for each picture of a film with 30 in a second. */
const PACE: number = 60;

/**
 * Count the equal pieces over a length of time that keep every corner and every direction.
 *
 * A turning speed has the matrix `R' R^T`, whose rates follow from those of `R`, and the
 * rates of the quaternion follow from `q' = w q / 2`. An error `e` of the quaternion turns
 * by less than `4 e`.
 *
 * @param arm Metres from the origin of the world to the frame where the contact was read.
 * @param far Metres from there to the farthest corner.
 */
function countParts(
  { place, axes }: AutoMovieKinematicsFrameVariation.IVariation,
  length: number,
  arm: number,
  far: number,
  { distance, angle }: Pick<IAutoMovieTolerance, "distance" | "angle">,
): number {
  // The matrix has three axes as its columns, so its rates are at most the root of three times theirs.
  const [first, second, third, fourth]: readonly number[] = Array.from(
    axes,
    (rate, order) => (order ? Math.sqrt(3) * rate : rate),
  );
  const speed: number = first!;
  const [one, two, three]: readonly [number, number, number] = [
    second! + speed * speed,
    third! + 3 * second! * speed,
    fourth! + 4 * third! * speed + 3 * second! * second!,
  ];
  const turns: number[] = [speed / 2];
  turns.push((one + speed * turns[0]!) / 2);
  turns.push((two + 2 * one * turns[0]! + speed * turns[1]!) / 2);
  turns.push(
    (three + 3 * two * turns[0]! + 3 * one * turns[1]! + speed * turns[2]!) / 2,
  );

  const turned: number = (4 * turns[3]!) / 384;
  const placed: number = (place[3]! + fourth! * arm) / 384;
  const most: number = Math.max(
    (turned * far + placed) / distance,
    (turned * Rotation.RAD2DEG) / angle,
  );
  return Math.max(1, Math.ceil(length * Math.sqrt(Math.sqrt(most))));
}
