import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagedCurve,
  IAutoMovieStagingCoursePoints,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IWayPart } from "./IWayPart";
import type { IWayPoint } from "./IWayPoint";
import type { IWayShape } from "./IWayShape";
import { joinPoints } from "./joinPoints";
import { keyTurns } from "./keyTurns";
import { orderPoints } from "./orderPoints";
import { pointPasses } from "./pointPasses";
import { readPart } from "./readPart";
import { standAt } from "./standAt";
import { tellWay } from "./tellWay";

/**
 * Lay a way through points, over their seconds where these are stated and else over the
 * distances between them.
 *
 * The distances keep the bend of the way small where near and far points follow each
 * other. Over the seconds a stated velocity is met, and a point at which nothing is stated
 * is passed without a halt. Over the distances the way takes the direction of a velocity, whose
 * size belongs to the pace. With a round the points move within it, so that the way bends
 * least. The begin, the last point, corners and stands keep their places.
 *
 * A point that contradicts the others is left out, and the way goes on through the rest.
 *
 * @param findings Gets what the way does not meet, and what was assumed for it.
 * @param work Charged the points before they are ordered, and each spline through them.
 * @returns The way, and the attitude when it is keyed.
 */
export function layPoints(
  course: AutoMovieResolvedNumbers<IAutoMovieStagingCoursePoints>,
  { start, skipped = 0, seconds, keys = null, keyPoints, duration: until, clock }: AutoMovieKinematicsPathLaying.ICourse,
  tolerance: number,
  findings: StagedFinding[],
  work?: IAutoMovieWorkObserver,
): IWayShape & { readonly attitude: IAutoMovieStagedCurve | null } {
  const list = ({ x, y, z }: IAutoMovieVector3): readonly number[] => [x, y, z];
  const apart = (a: readonly number[], b: readonly number[]): number => Math.sqrt(
    a.reduce((sum, value, c) => {
      const delta = value - b[c]!;
      return sum + delta * delta;
    }, 0),
  );
  const size = (one: readonly number[]): number => apart(
    one,
    one.map(() => 0),
  );
  const { points } = course;
  work?.debit("operations", points.length);
  const round: number = Math.max(0, course.round ?? 0);
  if (round !== (course.round ?? 0))
    findings.push(tellWay({
      kind: "range", value: course.round!, expected: "A round of at least 0",
      reason: "The way cannot miss its points by less than nothing, so it passes them.", fix: "State a round of 0 or more.",
    }, ["course", "round"]));

  const places: readonly (readonly number[])[] = points.map((point) =>
    list(point.place),
  );
  const from: readonly number[] = list(start.at.position);
  const extent: number = places.reduce(
    (most, place) => Math.max(most, apart(place, from)),
    0,
  );
  const same = (a: readonly number[], b: readonly number[]): boolean => apart(a, b) <=
    ROUNDING * extent;
  /** Whether a point states its place, its rest and its velocity as an earlier one does, or not at all. */
  const repeats = (point: number, earlier: number): boolean => {
    const { corner = false, velocity } = points[point]!;
    const first: AutoMovieResolvedNumbers<IAutoMovieStagingCoursePoints.IPoint> = points[earlier]!;
    const incoming = points[point]!.incoming;
    if (incoming && (!first.incoming || !same(list(incoming.place), list(first.incoming.place)) ||
      apart(list(incoming.velocity), list(first.incoming.velocity)) > ROUNDING * size(list(first.incoming.velocity))))
      return false;
    if (!same(places[point]!, places[earlier]!) || (corner && !first.corner)) return false;
    if (!velocity) return true;
    return first.velocity !== undefined &&
      apart(list(velocity), list(first.velocity)) <= ROUNDING * size(list(first.velocity));
  };
  // With no distance and no clock the whole way is one stand, with one finding.
  const begin = clock?.start ?? 0;
  const order: number[] = seconds
    ? [...orderPoints(seconds, repeats, skipped, findings, begin)]
    : extent === 0
      ? []
      : points.map((_, index) => index);
  // A first point at the begin itself says where the way begins.
  let entered: boolean = seconds !== null &&
    order.length > 0 &&
    seconds[order[0]!] === begin;
  if (entered && apart(from, places[order[0]!]!) > tolerance) {
    const [first] = order.splice(0, 1);
    entered = false;
    findings.push(tellWay({
      kind: "missed", value: apart(from, places[first!]!), expected: "A first point where the frame is",
      reason: `Point ${skipped + first!} is passed at the begin, and the frame is ${apart(from, places[first!]!)} m away from it then. The way leads from the frame to the next point.`,
      fix: "Give the point a later moment.",
    }, ["course", "points", skipped + first!]));
  }

  const stops: IStop[] = entered ? [] : [{ value: from, point: null }];
  for (const point of order) {
    const value: readonly number[] = places[point]!;
    if (!seconds && same(value, stops.at(-1)!.value)) {
      findings.push(tellWay({
        kind: "missing", value: skipped + point, expected: "Neighbours at two places, or a moment for each",
        reason: `Point ${skipped + point} lies where the way already is, and no moments say how long it stays there. It goes on at once.`,
        fix: "Leave the point out, or state the moments of all points.",
      }, ["course", "points", skipped + point], "warning"));
      continue;
    }
    stops.push({ value, point });
  }
  const last: number = seconds && order.length > 0
    ? seconds[order.at(-1)!]!
    : begin;
  const finish = Math.max(last, clock?.end ?? until ?? 0);
  const duration: number = clock ? 1 : finish;
  const end = clock ? finish : 1;
  const timed: boolean = seconds !== null && finish > begin;
  const passes: number[] = points.map(() => end);
  let place: IWayPart;
  let corners: readonly number[] = [];
  if (stops.length === 1 || (seconds && !timed)) {
    findings.push(
      tellWay(
        {
          kind: "missing",
          value: stops.length,
          expected: "A place apart from the begin, at a later moment",
          reason: "Nothing is left that leads away from the begin, so the frame stays there.",
          fix: "State another place or a later moment, or leave the path out.",
        },
        ["course", "points"],
        "warning",
      ),
    );
    ({ place } = standAt(stops[0]!.value, 0));
    if (clock) place = { ...place, times: [begin, end] };
  } else {
    leadAround();
    const metres: number[] = [0];
    for (let index: number = 1; index < stops.length; ++index)
      metres.push(metres[index - 1]! + apart(stops[index]!.value, stops[index - 1]!.value));
    const whole: number = metres.at(-1)!;
    const way: readonly IWayPoint[] = stops.map((
      { value, point: number },
      index,
    ) => {
      const point: AutoMovieResolvedNumbers<IAutoMovieStagingCoursePoints.IPoint> | null = number === null ? null : points[number]!;
      const corner: boolean = point?.corner ?? false;
      const velocity: readonly number[] = point?.velocity ? list(point.velocity) : [0, 0, 0];
      const speed: number = size(velocity);
      if (corner && index > 0 && speed > 0)
        findings.push(tellWay({
          kind: "conflict", value: speed, expected: "A corner at rest",
          reason: `Point ${skipped + number!} is a corner, at which the way rests, and has a velocity. The way rests.`, fix: "Leave the corner or the velocity out.",
        }, ["course", "points", skipped + number!, "velocity"]));
      // The parameter is the share of the time, or that of the distance, along which each metre leads one metre on.
      const stated: readonly number[] | null = !point?.velocity || (corner && index > 0) ? null
        : timed ? velocity.map((one) => one * duration) : speed > 0 ? velocity.map((
          one,
        ) => (one / speed) * whole) : null;
      const ahead: readonly number[] | null = timed ? (start.rate ? list(start.rate).map((
        one,
      ) => one * duration) : null)
        : start.along && list(start.along).map((one) => one * whole);
      return {
        at: timed ? (number === null ? begin : seconds![number]! / duration) : metres[index]! / whole, value, corner, round,
        ...(timed && point?.incoming && { incoming: {
          value: list(point.incoming.place),
          slope: list(point.incoming.velocity).map((one) => one * duration),
        } }),
        slope: stated ?? (index === 0 ? ahead : null),
        bend: index === 0 && ahead && !timed && start.bend ? list(start.bend).map((
          one,
        ) => one * whole * whole) : null,
      };
    });
    place = joinPoints(way, timed, same, tolerance, work);
    if (place.unresolved)
      return { place, passes, corners, backward: () => false, farthest: 0, attitude: null };
    if (place.splitBend)
      findings.push(tellWay({
        kind: "undecided", value: null, expected: "A cubic with finite coefficients",
        reason: "An interval is too short to store its cubic. Quadratic pieces keep the endpoint velocities and fit within the distance tolerance, but their bends may differ at a join.",
        fix: "Lengthen the interval if a continuous bend is needed.",
      }, ["course", "points"], "warning"));
    if (timed && last < finish) {
      // Keep the incoming derivative at the last point, then hold the place.
      place = {
        times: [...place.times, end],
        coefficients: [...place.coefficients, ...way.at(-1)!.value.flatMap((
          value,
        ) => [value, 0, 0, 0])],
      };
    }
    corners =
      way.flatMap(({ at, corner }, index) => (corner && index > 0 && index < way.length - 1 ? [at] : []));
    pointPasses(passes, stops, way, timed ? seconds : null, duration, begin, end);
  }

  const exact: boolean = round === 0 &&
    stops.filter(({ point }) => point !== null).length === points.length;
  return {
    place,
    passes,
    corners,
    backward: () => false,
    farthest: exact
      ? 0
      : passes.reduce(
          (most, at, index) =>
            Math.max(most, apart(readPart(place, 3, at), places[index]!)),
          0,
        ),
    attitude: course.attitude.type === "keyed"
      ? keyTurns(
          course.attitude,
          start.at.rotation,
          { points, passes, keys, keyPoints, duration: timed ? duration : null, begin, end },
          findings,
          work,
        )
      : null,
  };

  /** Lead a way that begins exactly away from its first place around to the left. */
  function leadAround(): void {
    if (timed || !start.along) return;
    const V = AutoMovieGeometryVector3;
    const ahead: IAutoMovieVector3 = V.normalize(start.along);
    const chord: readonly number[] = stops[1]!.value.map(
      (value, c) => value - stops[0]!.value[c]!,
    );
    if (
      list(ahead).reduce((sum, value, c) => sum + value * chord[c]!, 0) >
      -(1 - OPPOSITE) * size(chord)
    )
      return;
    const left: IAutoMovieVector3 = V.cross({ x: 0, y: 1, z: 0 }, ahead);
    const aside: IAutoMovieVector3 = V.length(left) > UPRIGHT
      ? V.normalize(left)
      : { x: 1, y: 0, z: 0 };
    stops.splice(1, 0, {
      point: null,
      value: list(V.addScaled(start.at.position, aside, size(chord) / 2)),
    });
    findings.push(tellWay({
      kind: "missing", value: 180, expected: "A first direction that is not opposite to the first point",
      reason: "The way begins in exactly the opposite direction to its first point, and nothing says to which side it turns. It turns to the left.",
      fix: "Lead the way aside by one more point.",
    }, ["course", "points", skipped], "warning"));
  }
}

/** Share of the extent of a course below which two places are one. */
const ROUNDING = 1e-9;

/**
 * How far the cosine between two directions may lie above -1 for them to be opposite. It
 * is an angle of about a millionth.
 */
const OPPOSITE = 1e-12;

/** Sine of the angle to the vertical up to which a direction has no left of its own. */
const UPRIGHT = 1e-6;

/** A place that the way passes. */
interface IStop {
  readonly value: readonly number[];

  /** Number of the declared point, or `null` for the begin and for a place that leads around. */
  readonly point: number | null;
}
