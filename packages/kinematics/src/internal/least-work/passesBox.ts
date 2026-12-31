import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import type { IFrameRates } from "./IFrameRates";
import type { ILandingSolid } from "./ILandingSolid";
import { pointSpeed } from "./pointSpeed";

/** One end of a segment. */
interface IEnd {
  /** Where it is at the begin of the part. */
  readonly place: IAutoMovieVector3;

  /** Greatest speed in the world. */
  readonly speed: number;
}

/**
 * Whether a segment surely stays beside a box over a part.
 *
 * A direction that stands in the link of the box parts both while each end lies further along it than the
 * box does. The room at the begin shrinks at most by the way of an end in the axes of that link. The three
 * axes of the box and the normal of the face that is met are tried.
 *
 * @param link Where the link of the box is at the begin, and its bounds.
 * @param normal The outward unit normal at the last end, in world axes.
 * @param isRigid Whether that face is a plane in the link of the box. Then no end comes nearer along its normal.
 * @returns `null` where no direction parts them at the begin, and `shorter` where one may cease to.
 */
export function passesBox(
  box: ILandingSolid["box"],
  link: { readonly at: IAutoMovieRigidTransform; readonly rates: IFrameRates },
  ends: readonly IEnd[],
  normal: IAutoMovieVector3,
  isRigid: boolean,
  seconds: number,
): "passes" | "shorter" | null {
  const { distance, dot, length, scale } = AutoMovieGeometryVector3;
  const at: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(link.at)(box.at);
  const { x, y, z } = box.half;
  const axes: readonly IAutoMovieVector3[] = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ].map((axis: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryQuaternion.rotateVector(at.rotation, axis));
  const drifts: readonly number[] = ends.map(
    ({ place, speed }: IEnd): number =>
      seconds * pointSpeed(speed, link.rates, distance(place, link.at.position), seconds),
  );
  const rounding: number = BOUND_ROUNDING *
    (length(at.position) + length(box.half) + Math.max(...ends.map(({ place }: IEnd): number => length(place))));
  let parts: boolean = false;
  for (const direction of [normal, ...axes, ...axes.map((axis) => scale(axis, -1))]) {
    const most: number = dot(direction, at.position) + rounding + [x, y, z].reduce(
      (sum: number, half: number, axis: number): number => sum + half * Math.abs(dot(direction, axes[axis]!)),
      0,
    );
    const rooms: readonly number[] = ends.map(({ place }: IEnd): number => dot(direction, place) - most);
    if (!rooms.every((room: number): boolean => room > 0)) continue;
    parts = true;
    const stands: boolean = isRigid && direction === normal;
    if (stands || rooms.every((room: number, end: number): boolean => room > drifts[end]!)) return "passes";
  }
  return parts ? "shorter" : null;
}
