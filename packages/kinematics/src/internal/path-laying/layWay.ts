import type { IAutoMovieStagedCurve, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { IWayShape } from "./IWayShape";
import { layFreeEnd } from "./layFreeEnd";
import { layPoints } from "./layPoints";
import { layRoute } from "./layRoute";
import { measureWay } from "./measureWay";
import { refuseWay } from "./refuseWay";
import { turnAlong } from "./turnAlong";

const PRODUCER = "AutoMovieKinematicsPathLaying.lay";

/** Lay a way in space over its own parameter from 0 to 1, with its attitude and its metres. */
export function layWay(
  { way, tolerance }: AutoMovieKinematicsPathLaying.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsPathLaying.ILaid> {
  if (tolerance.distance <= 0 || tolerance.angle <= 0)
    return refuseWay(PRODUCER, {
      kind: "range",
      value: Math.min(tolerance.distance, tolerance.angle),
      expected: "A tolerance above 0",
      reason: "An arc is no cubic, so a way always misses it by something, and a tolerance of 0 allows nothing.",
      fix: "State a tolerance above 0.",
    }, ["tolerance"]);
  const complete = (
    { place, passes, corners, farthest }: Omit<IWayShape, "backward">, attitude: IAutoMovieStagedCurve | null, even: boolean,
  ): IAutoMovieStagingResult<AutoMovieKinematicsPathLaying.ILaid> => {
    const curve: IAutoMovieStagedCurve = { kind: "place", width: 3, times: Float64Array.from(place.times), coefficients: Float64Array.from(place.coefficients) };
    const metres: Float64Array = measureWay(curve);
    return {
      success: true,
      value: {
        place: curve, attitude, even, length: metres.at(-1)!, metres,
        passes: Float64Array.from(passes), corners: Float64Array.from(corners), farthest,
      },
    };
  };
  if (way.type === "free") {
    const laid = layFreeEnd(way);
    if (!laid.success) return laid;
    return complete({ place: laid.value.place, passes: [], corners: [], farthest: 0 }, laid.value.attitude, way.seconds !== null);
  }

  // @todo Follow the heights of a ground, lie on a surface, miss a point by its round and
  // turn on the spot at a corner. A body on rough ground and an end that wipes a face need them.
  const { course, start, seconds, surface, heights } = way;
  if (course.type === "surface" || surface || heights || (course.type === "route" && course.onto))
    return refuseWay(PRODUCER, {
      kind: "unsupported",
      value: heights || (course.type === "route" && course.onto) ? "heights" : "surface",
      expected: "A way through points or along pieces in its frame",
      reason: "A way on a surface or over the heights of a ground is not laid yet.",
      fix: "State the way by points or by pieces with their own rise.",
    }, ["course"]);
  const points = course.type === "points" ? layPoints(course, start, seconds, tolerance.distance) : null;
  if (points && !points.success) return points;
  const laid = points ?? layRoute(course as Extract<typeof course, { readonly type: "route" }>, start, tolerance.distance);
  if (!laid.success) return laid;
  const shape: IWayShape = laid.value;
  const even: boolean = course.type === "points" && seconds !== null;
  if (course.attitude.type === "free") return complete(shape, null, even);
  if (course.attitude.type === "keyed") {
    if (points) return complete(shape, points.value.attitude, even);
    return refuseWay(PRODUCER, {
      kind: "unsupported",
      value: "keyed",
      expected: "An attitude along the pieces, or none",
      reason: "The attitude is keyed at moments, and the pieces of a way have none.",
      fix: "Let the attitude follow the way, or state a course through points with moments.",
    }, ["course", "attitude"]);
  }
  const curve: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.from(shape.place.times), coefficients: Float64Array.from(shape.place.coefficients),
  };
  const attitude = turnAlong(curve, course.attitude, start.at.rotation, shape.backward, tolerance.angle);
  return attitude.success ? complete(shape, attitude.value, even) : attitude;
}
