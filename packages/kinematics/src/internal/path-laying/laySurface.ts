import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieStagingCourseSurface,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { ISurfaceChart } from "./ISurfaceChart";
import type { IUpright } from "./IUpright";
import type { IWayPart } from "./IWayPart";
import type { IWayShape } from "./IWayShape";
import { blendLegs } from "./blendLegs";
import { chartSurface } from "./chartSurface";
import { fitPlaces } from "./fitPlaces";
import { readPart } from "./readPart";
import { refuseWay } from "./refuseWay";

const PRODUCER = "AutoMovieKinematicsPathLaying.lay";

/** Share of the coordinates below which two places are one. */
const ROUNDING = 1e-9;

/** Shares of the tolerance: the bends of a line, the joins, and the knots of the spline. */
const [LINE_SHARE, JOIN_SHARE, KNOT_SHARE] = [1 / 4, 1 / 4, 1 / 2] as const;

/**
 * Lay the shortest way over a surface through places on it, with rounded joins.
 *
 * It is laid in coordinates in which the shortest way is straight, and is brought back onto
 * the surface by a spline that keeps the tolerance. Its parameter is the share of its
 * metres. A way that turns back on its own line rests there.
 *
 * @param solid The solid that the surface names, in the frame of the course, or `null`.
 * @returns The way, and the outward direction of the surface along it.
 */
export function laySurface(
  { places }: IAutoMovieStagingCourseSurface,
  start: AutoMovieKinematicsPathLaying.IEnd,
  surface: IAutoMovieRigSurface,
  solid: IAutoMovieRigSolid | null,
  tolerance: number,
): IAutoMovieStagingResult<IWayShape & { readonly up: IUpright }> {
  const list = ({ x, y, z }: IAutoMovieVector3): readonly number[] => [x, y, z];
  const apart = (a: readonly number[], b: readonly number[]): number => Math.sqrt(a.reduce((sum, value, c) => sum + (value - b[c]!) ** 2, 0));
  const step = AutoMovieKinematicsEasedStep.shape({ peak: 0.5, meets: { type: "share", share: 1 } });
  if (!step.success) return step;
  const charted = chartSurface(surface, solid, LINE_SHARE * tolerance);
  if (!charted.success) return charted;
  const chart: ISurfaceChart = charted.value;
  const { at: begin, miss } = chart.enter(start.at.position);
  if (miss > tolerance)
    return refuseWay(PRODUCER, {
      kind: "missed",
      value: miss,
      expected: "A frame on the surface at the begin",
      reason: `The frame is ${miss} m away from the surface when the way begins.`,
      fix: "Bring the frame onto the surface first.",
    }, ["start"]);

  const vertices: (readonly number[])[] = [begin];
  /** The vertex of each declared place. */
  const stops: number[] = [];
  for (const [index, { place, at }] of places.entries()) {
    const located = chart.locate(place);
    if (!located.success) return located;
    const before: readonly number[] = vertices.at(-1)!;
    const { period, widest } = chart;
    const next: number[] = [...located.value];
    if (period !== null) next[next.length - 1]! -= period * Math.round((next.at(-1)! - before.at(-1)!) / period);
    if (apart(before, next) <= ROUNDING * Math.max(...before.map(Math.abs), ...next.map(Math.abs))) {
      if (index > 0 && (at === undefined || places[index - 1]!.at === undefined))
        return refuseWay(PRODUCER, {
          kind: "conflict",
          value: index,
          expected: "Neighbours at two places, or a moment for each",
          reason: `Place ${index} is where the way already is, and no moments say how long it stays there.`,
          fix: "Leave the place out, or state the moments of both.",
        }, ["course", "places", index]);
      stops.push(vertices.length - 1);
      continue;
    }
    const outside: number = chart.outside(before, next);
    if (outside > tolerance)
      return refuseWay(PRODUCER, {
        kind: "missed",
        value: outside,
        expected: "A straight way that stays on the surface",
        reason: `The straight way to place ${index} leaves the surface for ${outside} m.`,
        fix: "Lead the way around by one more place.",
      }, ["course", "places", index]);
    if (widest !== null) {
      const size: number = apart(before, before.map(() => 0));
      const cosine: number = before.reduce((sum, value, c) => sum + value * next[c]!, 0) / size ** 2;
      const aside: readonly number[] = next.map((value, c) => value - cosine * before[c]!);
      const sine: number = apart(aside, aside.map(() => 0)) / size;
      if (cosine < 0 && sine <= ROUNDING)
        return refuseWay(PRODUCER, {
          kind: "conflict",
          value: 180,
          expected: "Two places that are not opposite to each other",
          reason: `Place ${index} is exactly opposite to the one before it, so all ways around are as short.`,
          fix: "Lead the way by one more place.",
        }, ["course", "places", index]);
      const angle: number = AutoMovieGeometryMath.atan2(sine, cosine);
      const count: number = Math.ceil(angle / widest);
      for (let part: number = 1; part < count; ++part) {
        const [along, across] = [AutoMovieGeometryMath.cos((angle * part) / count), AutoMovieGeometryMath.sin((angle * part) / count) / sine];
        vertices.push(before.map((value, c) => along * value + across * aside[c]!));
      }
    }
    vertices.push(next);
    stops.push(vertices.length - 1);
  }
  if (vertices.length === 1)
    return refuseWay(PRODUCER, {
      kind: "conflict",
      value: 0,
      expected: "A place apart from the begin",
      reason: "All places are where the frame already is, so there is no way.",
      fix: "Leave the path out, or state another place.",
    }, ["course", "places"]);

  const direction: readonly number[] | null = start.along && chart.turn(start.at.position, start.along);
  const goes: readonly number[] = vertices[1]!.map((value, c) => (value - begin[c]!) / apart(vertices[1]!, begin));
  if (direction && apart(direction, goes) >= 2 - 1e-9)
    return refuseWay(PRODUCER, {
      kind: "conflict",
      value: 180,
      expected: "A first direction that is not opposite to the first place",
      reason: "The way begins in exactly the opposite direction to its first place, so it would fold onto itself.",
      fix: "Lead the way aside by one more place.",
    }, ["course", "places", 0]);
  const blended = blendLegs(vertices, direction && {
    direction, bend: start.bend ? chart.turn(start.at.position, start.bend) : direction.map(() => 0),
  }, step.value.bends, JOIN_SHARE * tolerance);
  const whole: number = blended.passes.at(-1)!;
  const width: number = begin.length;
  const rates: IWayPart = {
    times: blended.part.times,
    coefficients: blended.part.coefficients.map((_, index, all) => (index % 4 === 3 ? 0 : (index % 4 + 1) * all[index + 1]!)),
  };
  const lift = (metres: number, side: 1 | -1 = 1): readonly [place: IAutoMovieVector3, rate: IAutoMovieVector3] => {
    // Before a corner the direction is that in which the way came.
    const near: number = side === -1 ? metres - ROUNDING * whole : metres;
    const { place, rate } = chart.lift(readPart(blended.part, width, metres), readPart(rates, width, near));
    return [place, rate];
  };
  const times: number[] = [0];
  const coefficients: number[] = [];
  const borders: readonly number[] = [0, ...blended.corners, whole];
  for (let run: number = 1; run < borders.length; ++run) {
    const [from, to]: readonly [number, number] = [borders[run - 1]!, borders[run]!];
    const knots: number[] = blended.part.times.filter((at) => at >= from && at <= to);
    knots.push(...crossBreaks(from, to));
    const spots: readonly number[] = [from, ...knots.sort((a, b) => a - b), to]
      .filter((at, index, all) => index === 0 || at - all[index - 1]! > 1e-12 * whole);
    const part: IWayPart | null = fitPlaces(
      (at) => list(lift(at)[0]), spots, [list(lift(from)[1]), list(lift(spots.at(-1)!, -1)[1])],
      run === 1 && start.bend ? list(start.bend) : null, KNOT_SHARE * tolerance,
    );
    if (!part)
      return refuseWay(PRODUCER, {
        kind: "range",
        value: tolerance,
        expected: "A tolerance that at most 4096 places keep",
        reason: `The way over this surface needs more than 4096 places for ${tolerance} m.`,
        fix: "State a greater tolerance of distance.",
      }, ["tolerance", "distance"]);
    times.push(...part.times.slice(1).map((at) => at / whole));
    coefficients.push(...part.coefficients.map((value, index) => value * AutoMovieGeometryMath.pow(whole, index % 4)));
  }
  times[times.length - 1] = 1;
  const place: IWayPart = { times, coefficients };
  const passes: readonly number[] = stops.map((vertex) => (vertex === vertices.length - 1 ? 1 : blended.passes[vertex]! / whole));
  return {
    success: true,
    value: {
      place, passes, corners: blended.corners.map((at) => at / whole), backward: () => false,
      farthest: stops.reduce((most, vertex, index) => Math.max(most, apart(
        readPart(place, 3, passes[index]!), list(chart.lift(vertices[vertex]!, vertices[vertex]!.map(() => 0)).place),
      )), 0),
      up: (at) => {
        const { direction: outward, change } = chart.up(readPart(blended.part, width, at * whole), readPart(rates, width, at * whole));
        return { direction: outward, change: { x: change.x * whole, y: change.y * whole, z: change.z * whole } };
      },
    },
  };

  /** Metres at which the only coordinate of a line passes a jump of its bend. */
  function crossBreaks(from: number, to: number): readonly number[] {
    if (chart.breaks.length === 0) return [];
    const metres: number[] = [];
    const [first, last]: readonly [number, number] = [readPart(blended.part, 1, from)[0]!, readPart(blended.part, 1, to)[0]!];
    const rises: number = Math.sign(last - first);
    const [low, high]: readonly [number, number] = rises > 0 ? [first, last] : [last, first];
    const { period } = chart;
    for (const one of chart.breaks)
      for (let at: number = period === null ? one : one + period * Math.ceil((low - one) / period); at < high; at += period ?? Infinity)
        if (at > low) metres.push(from + (rises * (at - first)));
    return metres;
  }
}
