import type { IAutoMovieStagedCurve, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { IUpright } from "./IUpright";
import type { IWayPart } from "./IWayPart";
import type { IWayShape } from "./IWayShape";
import { findCorners } from "./findCorners";
import { followHeights } from "./followHeights";
import { keyTurns } from "./keyTurns";
import { layFreeEnd } from "./layFreeEnd";
import { layPoints } from "./layPoints";
import { layRoute } from "./layRoute";
import { laySurface } from "./laySurface";
import { measureWay } from "./measureWay";
import { openCorners } from "./openCorners";
import { refuseWay } from "./refuseWay";
import { turnAlong } from "./turnAlong";

const PRODUCER = "AutoMovieKinematicsPathLaying.lay";

/** The shape of a course, with what a surface or keys tell of its attitude. */
type Shape = IWayShape & { readonly attitude?: IAutoMovieStagedCurve | null; readonly up?: IUpright };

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
  if (way.type === "free") {
    const laid = layFreeEnd(way, tolerance.angle);
    if (!laid.success) return laid;
    return complete({ place: laid.value.place, passes: [], corners: [], farthest: 0 }, laid.value.attitude, way.seconds !== null);
  }

  const { course, start, seconds, heights } = way;
  const { attitude } = course;
  const laid: IAutoMovieStagingResult<Shape> = layCourse(way);
  if (!laid.success) return laid;
  const even: boolean = course.type === "points" && seconds !== null;
  const lifted: IAutoMovieStagingResult<IWayPart> = heights
    ? followHeights(laid.value.place, heights, laid.value.corners, tolerance.distance)
    : { success: true, value: laid.value.place };
  if (!lifted.success) return lifted;
  const shape: Shape = { ...laid.value, place: lifted.value };
  if (attitude.type === "free") return complete(shape, null, even);
  if (attitude.type === "keyed") {
    if (course.type === "points") return complete(shape, shape.attitude ?? null, even);
    if (course.type === "route")
      return refuseWay(PRODUCER, {
        kind: "missing",
        value: attitude.keys.length,
        expected: "An attitude along the pieces, or none",
        reason: "The attitude is keyed at moments, and the pieces of a way have none.",
        fix: "Let the attitude follow the way, or state a course through points with moments.",
      }, ["course", "attitude"]);
    const keyed = keyTurns(attitude, start.at.rotation, { points: course.places, passes: shape.passes, keys: null, duration: null });
    return keyed.success ? complete(shape, keyed.value, even) : keyed;
  }

  const turns = findCorners(curveOf(shape.place), shape.backward, tolerance.angle);
  if (even && turns.length > 0)
    return refuseWay(PRODUCER, {
      kind: "conflict",
      value: turns[0]!.angle,
      expected: "Time for a turn on the spot",
      reason: `The way turns by ${turns[0]!.angle} degrees at ${turns[0]!.at} of its time, and the moments of its points leave the frame none to turn with it.`,
      fix: "State the point twice with two moments, or let the way round it.",
    }, ["course", "attitude"]);
  const opened: IWayShape = turns.length === 0 ? shape : openCorners(shape, turns);
  const turned = turnAlong(curveOf(opened.place), attitude, start.at.rotation, { backward: opened.backward, up: shape.up ?? null }, tolerance.angle);
  return turned.success ? complete(opened, turned.value, even) : turned;

  function layCourse({ course: asked, surface, solid = null, keys = null }:AutoMovieKinematicsPathLaying.ICourse): IAutoMovieStagingResult<Shape> {
    if (asked.type !== "surface" && surface)
      return refuseWay(PRODUCER, {
        kind: "conflict",
        value: asked.type,
        expected: "Places on the surface, or no surface",
        reason: "Points and pieces lie in space, and a surface is given beside them.",
        fix: "State the way by places on the surface.",
      }, ["course"]);
    if (asked.type === "points") return layPoints(asked, start, seconds, keys, tolerance.distance);
    if (asked.type === "route") {
      if (asked.onto && !heights)
        return refuseWay(PRODUCER, {
          kind: "missing",
          value: asked.onto.join(", "),
          expected: "The heights of the bodies that the way follows",
          reason: "The way follows bodies in height, and no heights are given for them.",
          fix: "Name a ground whose heights are known, or state the rise of each piece.",
        }, ["course", "onto"]);
      return layRoute(asked, start, tolerance.distance);
    }
    if (!surface)
      return refuseWay(PRODUCER, {
        kind: "missing",
        value: null,
        expected: "The surface that carries the way",
        reason: "The way lies on a surface, and none is given.",
        fix: "Name a site with a surface.",
      }, ["course", "on"]);
    return laySurface(asked, start, surface, solid, tolerance.distance);
  }

  function curveOf({ times, coefficients }: IWayPart): IAutoMovieStagedCurve {
    return { kind: "place", width: 3, times: Float64Array.from(times), coefficients: Float64Array.from(coefficients) };
  }

  function complete(
    { place, passes, corners, farthest }: Omit<IWayShape, "backward">, turning: IAutoMovieStagedCurve | null, timed: boolean,
  ): IAutoMovieStagingResult<AutoMovieKinematicsPathLaying.ILaid> {
    const curve: IAutoMovieStagedCurve = curveOf(place);
    const metres: Float64Array = measureWay(curve);
    return {
      success: true,
      value: {
        place: curve, attitude: turning, even: timed, length: metres.at(-1)!, metres,
        passes: Float64Array.from(passes), corners: Float64Array.from(corners), farthest,
      },
    };
  }
}
