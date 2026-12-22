import {
  AutoMovieGeometryInterpolationOperations as Interpolation,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion as Rotation,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IScoreClock } from "./IScoreClock";
import type { IScoreHand } from "./IScoreHand";
import type { IScoreStation } from "./IScoreStation";

const { share } = Sampling.prepareMinimumJerk();
const Y: Vector = V.create(0, 1, 0);
const Z: Vector = V.create(0, 0, 1);

/** Where a wrist is at a moment of a passage. */
interface IScorePlace {
  /** The hand bone in the frame of the instrument. */
  readonly frame: Frame;
  /** The middle of the fingers that play, in the hand bone. */
  readonly point: Vector;
  /** How far one finger alone holds the hand, which then may turn on it. */
  readonly loose: number;
}

/**
 * Prepare the way of a wrist over the sites that its fingers play.
 *
 * At a station the ends of the bent fingers lie over their sites as nearly as a
 * rigid hand can: their middles meet, and the turn about the surface is the best
 * one in the least-squares sense (Horn, "Closed-form solution of absolute
 * orientation using unit quaternions", JOSA A 4(4), 1987, 629-642, for one turn:
 * the angle of the summed cross and dot products). One finger leaves that turn
 * open. Between stations the hand goes from rest to rest, and through those of a
 * strum on a cubic with their chord slopes.
 *
 * @param stations The places in their order, at least one.
 * @param heading The hand bone's turn over a surface whose way out is +Y.
 * @param read The site of a contact in the frame of the instrument, before it is pressed.
 */
export function prepareScoreWay(
  stations: readonly IScoreStation[],
  hand: IScoreHand,
  heading: Rotation,
  read: (key: IScoreClock.IContact) => Frame,
): (second: number) => IScorePlace {
  const places: readonly IScorePlace[] = stations.map(({ keys, lift }) => {
    const sites: readonly Frame[] = keys.map(read);
    const tips: readonly Vector[] = keys.map(({ digit }) => hand.tips.get(digit)!);
    const up: Vector = V.normalize(sites.reduce((sum, { rotation }) => V.add(sum, Q.rotateVector(rotation, Y)), V.create(0, 0, 0)));
    const level: Rotation = Q.multiply(
      Rotations.aimPlane(Y, Z, up, Q.rotateVector(sites[0]!.rotation, Z), 0), heading);
    const middle: Vector = mean(sites.map(({ position }) => position));
    const point: Vector = mean(tips);
    let cross: number = 0, dot: number = 0;
    for (const [i, { position }] of sites.entries()) {
      const wanted: Vector = V.subtract(position, middle);
      const shown: Vector = Q.rotateVector(level, V.subtract(tips[i]!, point));
      cross += V.dot(up, V.cross(shown, wanted));
      dot += V.dot(shown, wanted) - V.dot(shown, up) * V.dot(wanted, up);
    }
    const rotation: Rotation = Q.multiply(Q.prepareAxisAngle(up)(Math.atan2(cross, dot) * Rotations.RAD2DEG), level);
    return { point, loose: keys.length === 1 ? 1 : 0,
      frame: { rotation, position: V.subtract(V.addScaled(middle, up, lift), Q.rotateVector(rotation, point)) } };
  });
  /** Metres a second at which the hand goes through a station. */
  const pace = (i: number): Vector => {
    if (!stations[i]!.through || i === 0 || i === stations.length - 1) return V.create(0, 0, 0);
    return V.scale(V.subtract(places[i + 1]!.frame.position, places[i - 1]!.frame.position),
      1 / (stations[i + 1]!.from - stations[i - 1]!.to));
  };
  return (second) => {
    let i: number = 0, last: number = stations.length - 1;
    while (i < last) {
      const half: number = Math.ceil((i + last) / 2);
      if (stations[half]!.from <= second) i = half;
      else last = half - 1;
    }
    const { to } = stations[i]!;
    const here: IScorePlace = places[i]!;
    const next: IScoreStation | undefined = stations[i + 1];
    if (!next || second <= to) return here;
    const there: IScorePlace = places[i + 1]!;
    const span: number = next.from - to;
    const u: number = (second - to) / span;
    const eased: number = share(u);
    let position: Vector = V.prepareLerp(here.frame.position, there.frame.position)(eased);
    if (stations[i]!.through || next.through) {
      const [h00, h10, h01, h11] = Interpolation.cubicHermiteBasis(u, 0);
      position = V.add(
        V.addScaled(V.scale(here.frame.position, h00), pace(i), h10 * span),
        V.addScaled(V.scale(there.frame.position, h01), pace(i + 1), h11 * span));
    }
    return {
      frame: { position, rotation: Q.prepareSlerp(here.frame.rotation, there.frame.rotation)(eased) },
      point: V.prepareLerp(here.point, there.point)(eased),
      loose: here.loose + (there.loose - here.loose) * eased,
    };
  };
}

function mean(points: readonly Vector[]): Vector {
  return V.scale(points.reduce((sum, point) => V.add(sum, point)), 1 / points.length);
}
