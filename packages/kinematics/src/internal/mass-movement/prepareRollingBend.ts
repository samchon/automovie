import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFrameRates } from "../least-work/IFrameRates";
import { curveStretch } from "../least-work/curveStretch";
import { curveVariation } from "../least-work/curveVariation";
import { pointSurface } from "../motion-measuring/pointSurface";
import { holdsAt } from "../staged-motion/holdsAt";
import type { IRollingPair } from "../surface-rolling/IRollingPair";
import { findSpin } from "../surface-rolling/findSpin";
import type { IMovementSource } from "./IMovementSource";
import type { IRelationSide } from "./IRelationSide";
import type { RateBound } from "./RateBound";
import { boundRollingBend } from "./boundRollingBend";
import { listContactSpans } from "./listContactSpans";
import { readSpanRates } from "./readSpanRates";

/**
 * Prepare the bound of the third rate of the slip of a round side over a plane, or of a ball over a
 * ball.
 *
 * A wheel on an axle of its own is bounded from the link that carries the axle, and its turn
 * about the axle from the curve of its coordinate. Bounded as one whole turn, a wheel that rolls
 * evenly would look like one that shakes.
 *
 * @param sides The lower side and the round one, as the relation names them.
 * @param ratesOver Bounds the rates of the frame of a side over a part without a knot.
 * @param time Length below which no part is divided.
 * @returns Reads the bound over a part from the place of the round side at its begin. It is
 *   `Infinity` where only a shorter part can have a bound. It is `null` over any other curved
 *   surface, and where several points are equally low at the begin or a disc lies flat there.
 */
export function prepareRollingBend(
  { staging, pieces }: Pick<IMovementSource, "staging" | "pieces">,
  interval: IAutoMovieMotionInterval,
  { flat, round, surface, touch }: IRollingPair,
  [under, over]: readonly [IRelationSide, IRelationSide],
  ratesOver: (side: IRelationSide, part: IAutoMovieMotionInterval) => RateBound,
  time: number,
): (part: IAutoMovieMotionInterval, at: IAutoMovieRigidTransform) => number | null {
  const beneath: IAutoMovieVector3 | null = touch && findCentre();
  if (flat.body !== under.body || flat.link !== under.link ||
    round.body !== over.body || round.link !== over.link ||
    (touch && (!beneath || surface.points.length !== 1 || surface.disc)))
    return () => null;

  const toLink = AutoMovieGeometryRigidTransform.preparePoint(round.transform);
  const anchor: IAutoMovieVector3 = toLink(surface.points[0]!);
  const axle: IAxle | null = findAxle();
  return (part, at) => {
    const below: RateBound = ratesOver(under, part);
    const above: RateBound = ratesOver(over, part);
    const carried: RateBound = axle ? axle.ratesOver(part) : above;
    const spin: Float64Array | null = axle ? axle.spinOver(part) : NONE;
    if (!below || !above || !carried || !spin) return null;
    if (below === "shorter" || above === "shorter" || carried === "shorter") return Infinity;

    const lowest: IAutoMovieVector3 = findLowest(at);
    const middle: IAutoMovieVector3 = toLink(lowest);
    const beside: IAutoMovieVector3 = axle ? axle.project(middle) : middle;
    return boundRollingBend({
      flat: moveRates(below, AutoMovieGeometryVector3.distance(under.at.position, flat.transform.position)),
      hub: moveRates(carried, AutoMovieGeometryVector3.distance(axle ? axle.project(anchor) : over.at.position, beside)),
      round: above,
      spin,
      off: AutoMovieGeometryVector3.distance(middle, beside),
      tilt: axle?.tilt ?? 0,
      coaxial: axle?.coaxial ?? false,
      surface,
      lowest,
      beneath,
      at,
      seconds: part.end - part.start,
      time,
    });
  };

  /** Find the centre of a lower ball in the axes of its frame, or nothing where it is no ball. */
  function findCentre(): IAutoMovieVector3 | null {
    const own = flat.body < 0
      ? null
      : pointSurface(staging.bodies[flat.body]!.rig, flat);
    return own && own.points.length === 1 && !own.disc ? own.points[0]! : null;
  }

  /** Find the point of the round side that is lowest over the plane. */
  function findLowest({ rotation }: IAutoMovieRigidTransform): IAutoMovieVector3 {
    if (surface.points.length === 1) return surface.points[0]!;
    const up: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(rotation), { x: 0, y: 1, z: 0 });
    let lowest: IAutoMovieVector3 = surface.points[0]!;
    for (const point of surface.points) if (AutoMovieGeometryVector3.dot(point, up) < AutoMovieGeometryVector3.dot(lowest, up)) lowest = point;
    return lowest;
  }

  /** Find the link that carries the round side by one axis alone, which is the one about which it rolls. */
  function findAxle(): IAxle | null {
    if (round.body < 0 || surface.rolls === null) return null;
    const { rig, fixed } = staging.bodies[round.body]!;
    const { joint, parent, first, count } = rig.links[round.link]!;
    if (fixed || count !== 1 || findSpin(rig, round, staging.staging.tolerance) !== first)
      return null;
    const { frame, motion } = rig.rig.joints![joint]!;
    if (motion.type !== "axes") return null;
    const own = pieces.filter((one) => one.body === round.body &&
      one.interval.start < interval.end && one.interval.end > interval.start);
    if (own.some(({ parted }) => parted?.some(({ link }) => link === round.link))) return null;

    const { direction } = motion.axes[0]!;
    const project: IAxle["project"] = (point) => AutoMovieGeometryVector3.scale(direction, AutoMovieGeometryVector3.dot(direction, point));
    const place: IAutoMovieRigidTransform = {
      position: AutoMovieGeometryRigidTransform.preparePoint(frame)(project(anchor)),
      rotation: frame.rotation,
    };
    let spans: ReturnType<typeof listContactSpans> | undefined;
    const axis: IAutoMovieVector3 | null = surface.disc &&
      AutoMovieGeometryQuaternion.rotateVector(round.transform.rotation, surface.disc.axis);
    return {
      project,
      coaxial: surface.points.every((point) => {
        const at: IAutoMovieVector3 = toLink(point);
        return AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(direction, at)) <= SLACK * AutoMovieGeometryVector3.length(at);
      }),
      tilt: axis === null
        ? 0
        : Math.min(AutoMovieGeometryVector3.distance(axis, direction), AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.add(axis, direction))),
      ratesOver: (part) => {
        spans ??= listContactSpans(staging, pieces, interval, {
          ...over, link: parent, site: -1, place, at: place,
        });
        return readSpanRates(spans, part);
      },
      spinOver: (part) => {
        const piece = own.find((one) => holdsAt(one.interval, part.start, "right"));
        if (!piece) return null;
        const curve = piece.coordinates[first];
        if (!curve) return NONE;
        const cut = curveStretch(curve, part);
        if (!cut) return null;
        const [, speed, bend, third] = curveVariation(cut, false);
        return Float64Array.of(
          AutoMovieGeometryMath.radians(speed!),
          AutoMovieGeometryMath.radians(bend!),
          AutoMovieGeometryMath.radians(third!),
          0,
          0,
        );
      },
    };
  }
}

/** A turn that does not change. */
const NONE: Float64Array = new Float64Array(5);

/** Share of its distance by which rounding alone moves a point off its axis. */
const SLACK: number = 64 * Number.EPSILON;

/** Go on to another point that is rigid in the same link. */
function moveRates({ place, turn }: IFrameRates, arm: number): IFrameRates {
  return arm === 0
    ? { place, turn }
    : { place: place.map((rate, order) => rate + arm * turn[order]!), turn };
}

/** The axis on which a round side turns, seen from the link that carries it. */
interface IAxle {
  /** Gives the point of the axis beside a point of the round link. */
  readonly project: (point: IAutoMovieVector3) => IAutoMovieVector3;

  /** Length by which the unit axis of its disc leaves the direction of the axis. */
  readonly tilt: number;

  /** Whether all points of the surface lie on the axis, so that a turn about it moves none of them. */
  readonly coaxial: boolean;

  /** Bounds the rates of the point of the axis beside the first point of the surface. */
  readonly ratesOver: (part: IAutoMovieMotionInterval) => RateBound;

  /** Bounds the speed of the turn about it, and the rates of that speed, radians. */
  readonly spinOver: (part: IAutoMovieMotionInterval) => Float64Array | null;
}
