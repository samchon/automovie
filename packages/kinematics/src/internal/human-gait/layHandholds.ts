import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IClimbBar } from "./IClimbBar";
import type { IClimbBody } from "./IClimbBody";
import { WHOLE } from "./WHOLE";

/**
 * Lay the handholds of a crossing evenly along a bar, at most an arm's length apart.
 *
 * @param props.from A point over, under or on the bar, where the crossing starts.
 * @param props.along Metres along the bar's +X, negative the other way.
 */
export function layHandholds(props: {
  bar: IClimbBar;
  from: IAutoMovieVector3;
  along: number;
  body: IClimbBody;
}): IAutoMovieResult<IAutoMovieRigidTransform[], Registry.IRelative<string>, null> {
  const { bar: { frame, length }, from, along, body } = props;
  const axis: IAutoMovieVector3 = Q.rotateVector(frame.rotation, { x: 1, y: 0, z: 0 });
  const start: number = V.dot(V.subtract(from, frame.position), axis);
  // Each hand keeps its whole breadth on the bar.
  const room: number = length / 2 - body.hands.above / 2;
  for (const at of [start, start + along]) if (Math.abs(at) > room + Film.FILM_REFINEMENT)
    return motionFailure("motion.climb", "reach", at, "a grip between -" + room + " and " + room + " metres",
      "The crossing leaves the bar by " + (Math.abs(at) - room) + " metres.", ["props", "route", "along"]);
  const count: number = Math.max(1, Math.ceil(Math.abs(along) / (body.reach - body.shoulder) * WHOLE));
  return { success: true, value: Array.from({ length: count + 1 }, (_: unknown, k: number): IAutoMovieRigidTransform => ({
    position: V.addScaled(frame.position, axis, start + along * k / count), rotation: frame.rotation })) };
}
