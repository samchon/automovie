import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieStagingCourseSurface,
  IAutoMovieStagingResult,
  IAutoMovieSurfacePlace,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import { HALF_EASED_STEP } from "../path-timing/HALF_EASED_STEP";
import { trackPiece } from "../path-timing/trackPiece";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { metresOfShare } from "../staging-reading/metresOfShare";
import type { IExactCurve } from "./IExactCurve";
import type { ISurfaceChart } from "./ISurfaceChart";
import type { IUpright } from "./IUpright";
import type { IWayPart } from "./IWayPart";
import type { IWayShape } from "./IWayShape";
import { blendLegs } from "./blendLegs";
import { chartFlat } from "./chartFlat";
import { chartSurface } from "./chartSurface";
import { fadeOffset } from "./fadeOffset";
import { fitExact } from "./fitExact";
import { readPart } from "./readPart";
import { refuseWay } from "./refuseWay";
import { standAt } from "./standAt";
import { tellWay } from "./tellWay";

/** Share of the coordinates below which two places are one. */
const ROUNDING = 1e-9;

/** Share of the whole length up to which two knots are one, so that no piece is empty. */
const ONE_KNOT = 1e-12;

/**
 * How far the distance between the ends of two directions of length 1 may lie below 2 for
 * them to be opposite. It is an angle of less than a hundredth of a degree.
 */
const OPPOSITE = 1e-9;

/** Shares of the tolerance: the bends of a line, the joins, and the knots of the spline. */
const [LINE_SHARE, JOIN_SHARE, KNOT_SHARE] = [1 / 4, 1 / 4, 1 / 2] as const;

/**
 * Lay the shortest way over a surface through places on it, with rounded joins.
 *
 * It is laid in coordinates in which the shortest way is straight, and is brought back onto
 * the surface by a spline that keeps the tolerance. Its parameter is the share of its
 * metres. A way that turns back on its own line rests there. A frame that is not on the surface
 * at the begin comes onto it on the way to the first place.
 *
 * @param surface The surface, or `null` for the plane of the site.
 * @param solid The solid that the surface names, in the frame of the course, or `null`.
 * @param findings Gets what the way does not meet, and what was assumed for it.
 * @param work Charged the places, the joins and the crossings of a border before each, and each spline.
 * @returns The way, and the outward direction of the surface along it.
 *
 * @reference [M. P. do Carmo, Differential Geometry of Curves and Surfaces (Prentice-Hall, 1976), Ch. 4]: intrinsic chart geodesic routing mapped onto the surface and approximated by a tolerance-bounded cubic spline.
 */
export function laySurface(
  { places }: IAutoMovieStagingCourseSurface,
  start: AutoMovieKinematicsPathLaying.IEnd,
  surface: IAutoMovieRigSurface | null,
  solid: IAutoMovieRigSolid | null,
  tolerance: number,
  findings: StagedFinding[],
  work?: IAutoMovieWorkObserver,
): IAutoMovieStagingResult<IWayShape & { readonly up: IUpright }> {
  work?.debit("operations", places.length);
  const list = ({ x, y, z }: IAutoMovieVector3): readonly number[] => [x, y, z];
  const apart = (a: readonly number[], b: readonly number[]): number => Math.sqrt(
    a.reduce((sum, value, c) => {
      const difference = value - b[c]!;
      return sum + difference * difference;
    }, 0),
  );
  const chart: ISurfaceChart = surface === null
    ? chartFlat(null)
    : chartSurface(surface, solid, LINE_SHARE * tolerance, findings);
  const { at: begin, miss } = chart.enter(start.at.position);
  if (miss > tolerance)
    findings.push(tellWay({
      kind: "missed",
      value: miss,
      expected: "A frame on the surface at the begin",
      reason: `The frame is ${miss} m away from the surface when the way begins. It comes onto the surface on its way to the first place.`,
      fix: "Bring the frame onto the surface first.",
    }, ["course", "on"]));

  const vertices: (readonly number[])[] = [begin];
  /** The vertex of each declared place. */
  const stops: number[] = [];
  for (const [index, { place: stated, at }] of places.entries()) {
    // A plane without a surface has no end, so it has no share either.
    const metres: IAutoMovieSurfacePlace | null = surface !== null
      ? metresOfShare(surface, solid, stated)
      : stated.unit === "share" && (stated.along !== 0 || (stated.across ?? 0) !== 0)
        ? null
        : stated;
    if (metres === null)
      findings.push(tellWay({
        kind: "conflict",
        value: index,
        expected: "A share along a direction in which the surface ends",
        reason: `Place ${index} is a share along a direction in which the surface gives no end. The way passes the site there.`,
        fix: "State the place in metres.",
      }, ["course", "places", index]));
    const place: IAutoMovieSurfacePlace = metres ?? { along: 0, across: 0 };
    const located = chart.locate(place);
    if (located.out > 0)
      findings.push(tellWay({
        kind: "missed",
        value: located.out,
        expected: "A place that the site reaches on the surface",
        reason: `Place ${index}, at ${place.along} m along and ${place.across ?? 0} m across, lies ${located.out} m outside of what the site reaches on the surface.`,
        fix: "State a place on the surface.",
      }, ["course", "places", index]));
    const before: readonly number[] = vertices.at(-1)!;
    const { period, widest } = chart;
    const next: number[] = [...located.at];
    if (period !== null)
      next[next.length -
      1]! -= period * Math.round((next.at(-1)! - before.at(-1)!) / period);
    if (
      apart(before, next) <=
      ROUNDING * Math.max(...before.map(Math.abs), ...next.map(Math.abs))
    ) {
      if (
        index > 0 &&
        (at === undefined ||
        places[index -
        1]!.at === undefined)
      )
        findings.push(tellWay({
          kind: "missing",
          value: index,
          expected: "Neighbours at two places, or a moment for each",
          reason: `Place ${index} is where the way already is, and no moments say how long it stays there. It goes on at once.`,
          fix: "Leave the place out, or state the moments of both.",
        }, ["course", "places", index], "warning"));
      stops.push(vertices.length - 1);
      continue;
    }
    const outside: number = chart.outside(before, next);
    if (outside > tolerance)
      findings.push(tellWay({
        kind: "missed",
        value: outside,
        expected: "A straight way that stays on the surface",
        reason: `The straight way to place ${index} leaves the surface for ${outside} m.`,
        fix: "Lead the way around by one more place.",
      }, ["course", "places", index]));
    if (widest !== null) {
      const size: number = apart(
        before,
        before.map(() => 0),
      );
      const cosine: number = before.reduce((sum, value, c) => sum + value * next[c]!, 0) /
        (size * size);
      let aside: readonly number[] = next.map(
        (value, c) => value - cosine * before[c]!,
      );
      let sine: number = apart(aside, aside.map(() => 0)) / size;
      const angle: number = cosine < 0 && sine <= ROUNDING
        ? Math.PI
        : AutoMovieGeometryMath.atan2(sine, cosine);
      if (angle === Math.PI) {
        findings.push(tellWay({
          kind: "missing",
          value: 180,
          expected: "Two places that are not opposite to each other",
          reason: `Place ${index} is exactly opposite to the one before it, so all ways around are as short. The positive turn about the normal of the site is taken.`,
          fix: "Lead the way by one more place.",
        }, ["course", "places", index], "warning"));
        aside = around(before);
        sine = 1;
      }
      const count: number = Math.ceil(angle / widest);
      for (let part: number = 1; part < count; ++part) {
        const [along, across] = [
          AutoMovieGeometryMath.cos((angle * part) / count),
          AutoMovieGeometryMath.sin((angle * part) / count) / sine,
        ];
        vertices.push(
          before.map((value, c) => along * value + across * aside[c]!),
        );
      }
    }
    vertices.push(next);
    stops.push(vertices.length - 1);
  }
  if (vertices.length === 1) {
    findings.push(tellWay({
      kind: "missing",
      value: 0,
      expected: "A place apart from the begin",
      reason: "All places are where the frame already is, so it stays there.",
      fix: "Leave the path out, or state another place.",
    }, ["course", "places"], "warning"));
    const up = chart.up(
      begin,
      begin.map(() => 0),
    );
    return {
      success: true,
      value: {
        ...standAt(list(start.at.position), places.length, miss),
        up: { read: () => up, bounds: () => [1, 0, 0, 0, 0] },
      },
    };
  }

  const direction: readonly number[] | null = turnOff(
    start.along && chart.turn(start.at.position, start.along),
  );
  work?.debit("operations", vertices.length * begin.length);
  const blended = blendLegs(vertices, direction && {
    direction, bend: start.bend ? chart.turn(start.at.position, start.bend) : direction.map(() => 0),
  }, HALF_EASED_STEP.bends, JOIN_SHARE * tolerance);
  const whole: number = blended.passes.at(-1)!;
  const width: number = begin.length;
  const rates: IWayPart = {
    times: blended.part.times,
    coefficients: blended.part.coefficients.map(
      (_, index, all) => (index % 4 === 3
        ? 0
        : (index % 4 + 1) * all[index + 1]!),
    ),
  };
  /** The coordinates at some metres, their rate and the side of the surface, on the piece of `toward`. */
  const spotAt = (
    metres: number,
    toward: number,
  ): readonly [at: readonly number[], rate: readonly number[], side: readonly number[]] => [
    readPart(blended.part, width, metres, toward),
    readPart(rates, width, metres, toward),
    readPart(blended.part, width, toward),
  ];
  /** Sizes of the place and of the outward direction over the share of an interval in metres. */
  const boundsOf = (from: number, to: number): ReturnType<ISurfaceChart["bounds"]> => {
    const piece: number = trackPiece(blended.part.times, from + (to - from) / 2);
    const begins: number = blended.part.times[piece]!;
    return chart.bounds(
      begin.map((_, c) => blended.part.coefficients.slice(4 * (width * piece + c), 4 * (width * piece + c) + 4)),
      from - begins,
      to - begins,
    );
  };
  const exact: IExactCurve = {
    read: (at, toward) => {
      const { place, rate } = chart.lift(...spotAt(at, toward));
      return { value: list(place), rate: list(rate) };
    },
    bounds: (from, to) => boundsOf(from, to)?.place ?? null,
  };
  const times: number[] = [0];
  const coefficients: number[] = [];
  let unresolved: boolean = false;
  const borders: readonly number[] = [0, ...blended.corners, whole];
  for (let run: number = 1; run < borders.length; ++run) {
    const [from, to]: readonly [number, number] = [
      borders[run - 1]!,
      borders[run]!,
    ];
    const knots: number[] = blended.part.times.filter(
      (at) => at >= from && at <= to,
    );
    knots.push(...crossBreaks(from, to));
    const spots: readonly number[] = [from, ...knots.sort((a, b) => a - b), to]
      .filter((at, index, all) => index === 0 || at - all[index - 1]! > ONE_KNOT * whole);
    const allowed: number = KNOT_SHARE * tolerance;
    const { part, missed, divisible } = fitExact(
      exact,
      spots,
      { rests: [false, false], bend: run === 1 && start.bend ? list(start.bend) : null },
      undefined,
      allowed,
      work,
    );
    if (part.unresolved) unresolved = true;
    if (missed > allowed && !divisible)
      findings.push(tellWay({
        kind: "undecided",
        value: [from, to],
        expected: "A surface interval that can be refined to the distance tolerance",
        reason: "The distance to the surface could not be bounded by another subdivision. The last spline is kept.",
        fix: "Space neighbouring points farther apart.",
      }, ["tolerance", "distance"]));
    else if (missed > allowed)
      findings.push(tellWay({
        kind: "range",
        value: tolerance,
        expected: "A tolerance that at most 4096 places keep",
        reason: `The way over this surface is not proven to keep ${tolerance} m with 4096 places. It can miss the surface by up to ${missed} m.`,
        fix: "State a greater tolerance of distance.",
      }, ["tolerance", "distance"]));
    times.push(...part.times.slice(1).map((at) => at / whole));
    coefficients.push(
      ...part.coefficients.map((value, index) => value * AutoMovieGeometryMath.pow(whole, index % 4)),
    );
  }
  if (unresolved)
    return refuseWay("AutoMovieKinematicsPathLaying.lay", {
      kind: "undecided", value: null, expected: "Places that have a spline through them",
      reason: "Two knots of the way over this surface lie so near to each other that no curve can be written between them.",
      fix: "Space neighbouring places farther apart.",
    }, ["course", "places"]);
  times[times.length - 1] = 1;
  const passes: readonly number[] = stops.map(
    (vertex) => (vertex === vertices.length - 1
      ? 1
      : blended.passes[vertex]! / whole),
  );
  const surfaced: IWayPart = { times, coefficients };
  const [x, y, z]: readonly number[] = readPart(surfaced, 3, 0);
  const place: IWayPart = miss > tolerance
    ? fadeOffset(
        surfaced,
        [
          start.at.position.x - x!,
          start.at.position.y - y!,
          start.at.position.z - z!,
        ],
        passes.find((at) => at > 0)!,
      )
    : surfaced;
  return {
    success: true,
    value: {
      place,
      passes,
      corners: blended.corners.map((at) => at / whole),
      backward: () => false,
      farthest: stops.reduce(
        (most, vertex, index) =>
          Math.max(
            most,
            apart(
              readPart(place, 3, passes[index]!),
              list(
                chart.lift(vertices[vertex]!, vertices[vertex]!.map(() => 0)).place,
              ),
            ),
          ),
        0,
      ),
      up: {
        read: (at, toward) => {
          const { direction: outward, change } = chart.up(...spotAt(at * whole, toward * whole));
          return { direction: outward, change: AutoMovieGeometryVector3.scale(change, whole) };
        },
        bounds: (from, to) => boundsOf(from * whole, to * whole)?.up ?? null,
      },
    },
  };

  /** A place on a ball a quarter of a turn on from another one, by the positive turn about the normal of the site. */
  function around(at: readonly number[]): readonly number[] {
    const V = AutoMovieGeometryVector3;
    const from: IAutoMovieVector3 = { x: at[0]!, y: at[1]!, z: at[2]! };
    const left: IAutoMovieVector3 = V.cross({ x: 0, y: 1, z: 0 }, from);
    // From the pole itself that turn leads nowhere, and the one about `+X` counts.
    const side: IAutoMovieVector3 = V.length(left) > ROUNDING * V.length(from)
      ? left
      : V.cross({ x: 1, y: 0, z: 0 }, from);
    return list(V.scale(side, V.length(from) / V.length(side)));
  }

  /** The first direction, with one more vertex to the left where it is opposite to the first place. */
  function turnOff(ahead: readonly number[] | null): readonly number[] | null {
    const first: readonly number[] = vertices[1]!;
    const length: number = apart(first, begin);
    if (
      ahead === null ||
      apart(ahead, first.map((value, c) => (value - begin[c]!) / length)) < 2 - OPPOSITE
    )
      return ahead;
    const [a, b, c]: readonly number[] = ahead;
    if (ahead.length === 1) {
      findings.push(tellWay({
        kind: "conflict",
        value: 180,
        expected: "A first direction toward the first place",
        reason: "The way begins in the opposite direction to its first place, and a line has no side to which it could turn. It turns back at once.",
        fix: "Let the frame rest before the way begins, or lead it on by one more place.",
      }, ["course", "places", 0]));
      return null;
    }
    let vertex: readonly number[];
    if (ahead.length === 2)
      vertex = [begin[0]! + (length / 2) * b!, begin[1]! - (length / 2) * a!];
    else {
      const V = AutoMovieGeometryVector3;
      const out: IAutoMovieVector3 = {
        x: begin[0]!,
        y: begin[1]!,
        z: begin[2]!,
      };
      const left: IAutoMovieVector3 = V.normalize(
        V.cross(out, { x: a!, y: b!, z: c! }),
      );
      vertex =
        list(V.scale(V.normalize(V.addScaled(out, left, length / 2)), V.length(out)));
    }
    vertices.splice(1, 0, vertex);
    stops.forEach((stop, index) => (stops[index] = stop > 0 ? stop + 1 : 0));
    findings.push(tellWay({
      kind: "missing",
      value: 180,
      expected: "A first direction that is not opposite to the first place",
      reason: "The way begins in exactly the opposite direction to its first place, and nothing says to which side it turns. It turns to the left.",
      fix: "Lead the way aside by one more place.",
    }, ["course", "places", 0], "warning"));
    return ahead;
  }

  /** Metres at which the only coordinate of a line passes a jump of its bend. */
  function crossBreaks(from: number, to: number): readonly number[] {
    if (chart.breaks.length === 0) return [];
    const metres: number[] = [];
    const [first, last]: readonly [number, number] = [
      readPart(blended.part, 1, from)[0]!,
      readPart(blended.part, 1, to)[0]!,
    ];
    const rises: number = Math.sign(last - first);
    const [low, high]: readonly [number, number] = rises > 0
      ? [first, last]
      : [last, first];
    const { period } = chart;
    for (const one of chart.breaks)
      for (
        let at: number = period === null ? one : one + period * Math.ceil((low - one) / period);
        at < high;
        at += period ?? Infinity
      ) {
        work?.debit("operations");
        if (at > low) metres.push(from + (rises * (at - first)));
      }
    return metres;
  }
}
