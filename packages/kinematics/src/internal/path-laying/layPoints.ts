import type {
  IAutoMovieStagedCurve,
  IAutoMovieStagingCoursePoints,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { IWayPart } from "./IWayPart";
import type { IWayPoint } from "./IWayPoint";
import type { IWayShape } from "./IWayShape";
import { joinPoints } from "./joinPoints";
import { keyTurns } from "./keyTurns";
import { refuseWay } from "./refuseWay";

const PRODUCER = "AutoMovieKinematicsPathLaying.lay";

/** Share of the extent of a course below which two places are one. */
const ROUNDING = 1e-9;

/**
 * Lay a way through points, over their seconds where these are stated and else over the
 * distances between them.
 *
 * The distances keep the bend of the way small where near and far points follow each
 * other. Over the seconds a stated velocity is met, and a point at which nothing is stated
 * is passed without a halt.
 *
 * @returns The way, and the attitude when it is keyed.
 */
export function layPoints(
  course: IAutoMovieStagingCoursePoints,
  start: AutoMovieKinematicsPathLaying.IEnd,
  seconds: Float64Array | null,
  tolerance: number,
): IAutoMovieStagingResult<IWayShape & { readonly attitude: IAutoMovieStagedCurve | null }> {
  const list = ({ x, y, z }: IAutoMovieVector3): readonly number[] => [x, y, z];
  const apart = (a: readonly number[], b: readonly number[]): number => Math.sqrt(a.reduce((sum, value, c) => sum + (value - b[c]!) ** 2, 0));
  const conflict = (value: number | null, expected: string, reason: string, fix: string, segments: readonly (string | number)[]): IAutoMovieStagingResult<never> =>
    refuseWay(PRODUCER, { kind: "conflict", value, expected, reason, fix }, segments);
  if (course.round)
    return refuseWay(PRODUCER, {
      kind: "unsupported",
      value: course.round,
      expected: "A way through each point",
      reason: "A way that may miss its points is not laid yet.",
      fix: "Leave the round out.",
    }, ["round"]);
  const { points } = course;
  if (seconds)
    for (let index: number = 0; index < points.length; ++index)
      if (seconds[index]! < 0 || (index > 0 && seconds[index]! <= seconds[index - 1]!))
        return conflict(seconds[index]!, "Seconds from the begin on in rising order", `Point ${index} is passed at ${seconds[index]!} s, which does not follow the moment before it.`, "Order the points by their moments.", ["points", index]);
  const moving: number = seconds ? -1 : points.findIndex((point) => point.velocity);
  if (moving !== -1)
    return refuseWay(PRODUCER, {
      kind: "missing",
      value: moving,
      expected: "A moment for each point",
      reason: `Point ${moving} has a velocity, and without the moments of the points it has no meaning.`,
      fix: "State the moment of each point, or leave the velocity out.",
    }, ["points", moving, "velocity"]);

  const places: readonly (readonly number[])[] = [list(start.at.position), ...points.map((point) => list(point.place))];
  const extent: number = places.reduce((most, place) => Math.max(most, apart(place, places[0]!)), 0);
  const same = (a: readonly number[], b: readonly number[]): boolean => apart(a, b) <= ROUNDING * extent;
  // A first point at the begin itself says where the way begins.
  const entered: boolean = seconds !== null && seconds[0] === 0;
  if (entered && apart(places[0]!, places[1]!) > tolerance)
    return conflict(apart(places[0]!, places[1]!), "A first point where the frame is", `The first point is passed at the begin, and the frame is ${apart(places[0]!, places[1]!)} m away from it then.`, "Give the first point a later moment.", ["points", 0]);
  const passed: readonly (readonly number[])[] = entered ? places.slice(1) : places;

  const duration: number = seconds ? seconds.at(-1)! : 0;
  if (seconds && duration <= 0)
    return conflict(duration, "A last moment behind the begin", "All points are passed at the begin, so there is no way.", "State a later moment.", ["points"]);
  const metres: number[] = [0];
  for (let index: number = 1; index < passed.length; ++index) metres.push(metres[index - 1]! + apart(passed[index]!, passed[index - 1]!));
  const whole: number = metres.at(-1)!;
  const twin: number = seconds ? -1 : passed.findIndex((place, index) => index > 0 && same(place, passed[index - 1]!));
  if (twin !== -1)
    return conflict(whole, "Neighbours at two places, or a moment for each", `Point ${twin - 1} lies where the way already is, and no moments say how long it stays there.`, "Leave the point out, or state the moments of all points.", ["points", twin - 1]);
  const shares: readonly number[] = passed.map((_, index) =>
    seconds ? (entered ? seconds[index]! : index === 0 ? 0 : seconds[index - 1]!) / duration : metres[index]! / whole);

  const ahead: readonly number[] | null = seconds ? (start.rate ? list(start.rate).map((value) => value * duration) : null) : start.along && list(start.along).map((value) => value * whole);
  const chord: readonly number[] = passed[1] ? passed[1].map((value, c) => value - passed[0]![c]!) : [0, 0, 0];
  const size = (one: readonly number[]): number => apart(one, one.map(() => 0));
  if (!seconds && ahead && ahead.reduce((sum, value, c) => sum + value * chord[c]!, 0) <= -(1 - 1e-12) * size(ahead) * size(chord))
    return conflict(180, "A first direction that is not opposite to the first point", "The way begins in exactly the opposite direction to its first point, so it would fold onto itself.", "Lead the way aside by one more point.", ["points", 0]);
  const way: readonly IWayPoint[] = passed.map((value, index) => {
    const point: IAutoMovieStagingCoursePoints.IPoint | undefined = points[entered ? index : index - 1];
    const stated: readonly number[] | null = seconds && point?.velocity ? list(point.velocity).map((one) => one * duration) : null;
    return {
      at: shares[index]!, value, corner: point?.corner ?? false,
      slope: stated ?? (index === 0 ? ahead : null),
      bend: index === 0 && ahead && !seconds && start.bend ? list(start.bend).map((one) => one * whole * whole) : null,
    };
  });
  const fast: number = way.findIndex(({ corner, slope }, index) => index > 0 && corner && slope?.some((value) => value !== 0));
  if (fast !== -1)
    return conflict(null, "A corner at rest", `Point ${entered ? fast : fast - 1} is a corner, at which the way rests, and has a velocity.`, "Leave the corner or the velocity out.", ["points", entered ? fast : fast - 1]);
  const place: IWayPart = joinPoints(way, seconds !== null, same);

  let attitude: IAutoMovieStagedCurve | null = null;
  if (course.attitude.type === "keyed") {
    const keyed = keyTurns(course.attitude, course, start.at.rotation, seconds, shares, entered, duration);
    if (!keyed.success) return keyed;
    attitude = keyed.value;
  }
  return {
    success: true,
    value: {
      place, attitude, passes: shares.slice(entered ? 0 : 1), farthest: 0, backward: () => false,
      corners: way.flatMap(({ at, corner }, index) => (corner && index > 0 && index < way.length - 1 ? [at] : [])),
    },
  };
}
