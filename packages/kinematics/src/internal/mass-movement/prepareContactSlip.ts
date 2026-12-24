import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { ContactSlip } from "./ContactSlip";
import type { IBodyPlacing } from "./IBodyPlacing";
import type { IContactRound } from "./IContactRound";
import type { IMovementSource } from "./IMovementSource";
import type { IRelationSide } from "./IRelationSide";
import { findBodyPieces } from "./findBodyPieces";
import { placeRelationSide } from "./placeRelationSide";
import { prepareBodyPlacing } from "./prepareBodyPlacing";
import { seeRolling } from "./seeRolling";

/**
 * Prepare how fast the borne side of a contact passes the bearing one.
 *
 * Both are read at one place: where a round side touches, and else at a point that goes with one of
 * them, for which it makes no difference while they lie on each other.
 *
 * @param second At which the contact was read.
 * @param sides The bearing side, then the borne one.
 * @param middle Middle of the contact there, metres in the world.
 * @param normal From the bearing side to the borne one there.
 * @param round What rolls in the contact, or `null`.
 * @returns Nothing where one side is found by a rule or has no movement of its own yet.
 */
export function prepareContactSlip(
  producer: string,
  source: IMovementSource,
  interval: IAutoMovieMotionInterval,
  second: number,
  [bearer, other]: readonly [IRelationSide, IRelationSide],
  middle: Vector,
  normal: Vector,
  round: IContactRound | null,
): ContactSlip | null {
  const { staging, pieces } = source;
  const isKnown = ({ body, slides }: IRelationSide): boolean => {
    if (slides) return false;
    const own: IAutoMovieResolvedPieces | undefined = body < 0
      ? undefined
      : findBodyPieces(pieces, body, interval);
    return body < 0 || (own ? own.place !== null : staging.bodies[body]!.fixed);
  };
  if (!isKnown(bearer) || !isKnown(other)) return null;
  if (round)
    return (stretch, at) => {
    const seen = seeRolling(source, round.pair, stretch, at);
    return seen && V.scale(seen.slip, round.borne ? 1 : -1);
  };

  const place = (
    stretch: IAutoMovieMotionInterval,
    at: number,
  ): readonly [IPlaced, IPlaced] | null => {
    const { now }: IBodyPlacing = prepareBodyPlacing(
      producer,
      staging,
      pieces,
      stretch,
      at,
      true,
    );
    const placed: readonly IAutoMovieStagingResult<IPlaced>[] = [bearer, other].map(
      ({ frame }) => placeRelationSide(producer, source, frame, now, at),
    );
    return placed.every((one) => one.success)
      ? [placed[0]!.value!, placed[1]!.value!]
      : null;
  };
  const read = place(interval, second);
  if (!read) return null;
  const own: Vector = Rigid.prepareLocalPoint(read[0].at)(middle);
  const back: IAutoMovieQuaternion = Q.inverse(read[0].at.rotation);
  const upright: Vector = Q.rotateVector(back, normal);
  return (stretch, at) => {
    const placed = place(stretch, at);
    if (!placed?.[0].velocity || !placed[1].velocity) return null;
    const point: Vector = Rigid.preparePoint(placed[0].at)(own);
    const [under, over] = placed.map(({ at: { position }, velocity }): Vector =>
      V.add(
        velocity!.linear,
        V.scale(
          V.cross(velocity!.angular, V.subtract(point, position)),
          AutoMovieGeometryMath.radians(1),
        ),
      ),
    );
    const up: Vector = Q.rotateVector(placed[0].at.rotation, upright);
    const passed: Vector = V.subtract(over!, under!);
    return V.addScaled(passed, up, -V.dot(passed, up));
  };
}

type IPlaced = AutoMovieKinematicsFrameReading.IPlaced;
