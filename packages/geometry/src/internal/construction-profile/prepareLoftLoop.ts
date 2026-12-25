import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionLoft,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import { createNaturalSpline } from "../curve-interpolation/createNaturalSpline";
import { deriveNaturalSpline } from "../curve-interpolation/deriveNaturalSpline";
import { evaluateNaturalSpline } from "../curve-interpolation/evaluateNaturalSpline";
import type { IJoinedLoftSections } from "./IJoinedLoftSections";
import type { ILoftLoopCurve } from "./ILoftLoopCurve";
import type { ILoftOutline } from "./ILoftOutline";
import type { IPreparedLoftLoop } from "./IPreparedLoftLoop";
import { joinLoftSections } from "./joinLoftSections";
import { prepareLoftOutline } from "./prepareLoftOutline";

/**
 * Carry the outlines of a loop's sections along the stations.
 *
 * Each section weighs in with its cardinal natural spline, so a phase follows
 * the natural cubic through all sections. A guide adds the natural spline of
 * its distance from that surface, zero at every section, with a quintic step
 * that falls to zero at the neighbouring joints.
 */
export function prepareLoftLoop(
  loop: IAutoMovieConstructionLoft.ILoop,
): IPreparedLoftLoop | string {
  const stations: number[] = loop.sections.map((s): number => 1000 * s.station);
  if (
    stations.length < 2 ||
    stations.some((s, i): boolean => i > 0 && !(s > stations[i - 1]!))
  )
    return "at least two sections by increasing station required";
  for (const [i, { outline }] of loop.sections.entries())
    if (
      outline.length < 1 ||
      outline.length === 2 ||
      (outline.length === 1 && i > 0 && i + 1 < stations.length)
    )
      return "an outline has at least three knots, or one at the first or last section";
  if (loop.sections.every((section): boolean => section.outline.length === 1))
    return "one section needs an outline";
  const joined: IJoinedLoftSections | string = joinLoftSections(loop.sections);
  if (typeof joined === "string") return joined;
  const outlines: ILoftOutline[] = joined.sections.map(
    ({ knots, phases }): ILoftOutline => {
      if (knots.length > 1) return prepareLoftOutline(knots, phases);
      const point: AutoMovieVector2Tuple = [
        1000 * knots[0]!.point[0],
        1000 * knots[0]!.point[1],
      ];
      return {
        phases: [],
        corners: [],
        at: (): ReturnType<ILoftOutline["at"]> => [point, [0, 0], [0, 0]],
      };
    },
  );
  const weights: IAutoMovieNaturalCubicSpline[] = stations.map(
    (_, i): IAutoMovieNaturalCubicSpline =>
      createNaturalSpline(
        stations,
        stations.map((__, k): number => (k === i ? 1 : 0)),
      ),
  );
  let held: { station: number; rows: [number, number, number][] } | undefined;
  function weigh(station: number): [number, number, number][] {
    if (held?.station !== station)
      held = {
        station,
        rows: weights.map((spline): [number, number, number] => [
          evaluateNaturalSpline(spline, station),
          ...deriveNaturalSpline(spline, station),
        ]),
      };
    return held.rows;
  }
  function plain(
    station: number,
    phase: number,
    within: number,
  ): ILoftLoopCurve {
    const sum: ILoftLoopCurve = {
      p: [0, 0],
      s: [0, 0],
      t: [0, 0],
      ss: [0, 0],
      st: [0, 0],
      tt: [0, 0],
    };
    for (const [i, [value, first, second]] of weigh(station).entries()) {
      if (value === 0 && first === 0 && second === 0) continue;
      const [p, t, tt] = outlines[i]!.at(phase, within);
      for (const k of [0, 1] as const) {
        sum.p[k] += value * p[k];
        sum.s[k] += first * p[k];
        sum.ss[k] += second * p[k];
        sum.t[k] += value * t[k];
        sum.st[k] += first * t[k];
        sum.tt[k] += value * tt[k];
      }
    }
    return sum;
  }
  const guides: {
    joint: number;
    before: number;
    after: number;
    paths: IAutoMovieNaturalCubicSpline[];
  }[] = [];
  for (const guide of loop.guides ?? []) {
    const index: number = joined.marks.indexOf(guide.mark);
    if (index < 0) return `no section carries the guided mark ${guide.mark}`;
    if (guides.some((other): boolean => other.joint === joined.joints[index]))
      return `the mark ${guide.mark} has two guides`;
    const joint: number = joined.joints[index]!;
    const rows: [number, number, number][] = stations.map((s) => [s, 0, 0]);
    for (const { station, point } of guide.points) {
      const at: number = 1000 * station;
      if (
        !(at > stations[0]! &&
        at < stations.at(-1)!) ||
        rows.some((r) => r[0] === at)
      )
        return "a guide's stations lie inside the loop, once each and between its sections";
      const { p } = plain(at, joint, joint);
      rows.push([at, 1000 * point[0] - p[0], 1000 * point[1] - p[1]]);
    }
    rows.sort((a, b): number => a[0] - b[0]);
    const count: number = joined.joints.length;
    guides.push({
      joint,
      before: joint - (index > 0 ? joined.joints[index - 1]! : joined.joints[count - 1]! - 1),
      after: (index + 1 < count ? joined.joints[index + 1]! : joined.joints[0]! + 1) - joint,
      paths: [1, 2].map((k): IAutoMovieNaturalCubicSpline =>
        createNaturalSpline(
          rows.map((r): number => r[0]),
          rows.map((r): number => r[k]!),
        ),
      ),
    });
  }
  return {
    corners: distinctPhases(outlines.flatMap((outline) => outline.corners)),
    knots: distinctPhases([
      ...joined.joints,
      ...outlines.flatMap((outline) => outline.phases),
    ]),
    at: (station: number, phase: number, within: number): ILoftLoopCurve => {
      const sum: ILoftLoopCurve = plain(station, phase, within);
      for (const { joint, before, after, paths } of guides) {
        // A single joint's two sides cover the turn twice and add up to one.
        for (const turn of [-1, 0, 1]) {
          const ahead: number = within + turn - joint >= 0 ? after : before;
          const signed: number = phase + turn - joint;
          const inside: number = within + turn - joint;
          if (inside < -before || inside > after) continue;
          const sign: number = inside >= 0 ? -1 : 1;
          const x: number = Math.min(1, Math.max(0, 1 + (sign * signed) / ahead));
          const step: number = x * x * x * (x * (6 * x - 15) + 10);
          const slope: number = (sign / ahead) * 30 * x * x * (x - 1) * (x - 1);
          const bend: number = (60 * x * (x * (2 * x - 3) + 1)) / (ahead * ahead);
          for (const k of [0, 1] as const) {
            const value: number = evaluateNaturalSpline(paths[k]!, station);
            const [first, second] = deriveNaturalSpline(paths[k]!, station);
            sum.p[k] += value * step;
            sum.s[k] += first * step;
            sum.ss[k] += second * step;
            sum.t[k] += value * slope;
            sum.st[k] += first * slope;
            sum.tt[k] += value * bend;
          }
        }
      }
      return sum;
    },
  };
}

/** Sort phases and keep one of those equal within their rounding. */
function distinctPhases(phases: readonly number[]): number[] {
  const kept: number[] = [];
  for (const phase of [...phases].sort((a, b): number => a - b))
    if (kept.length === 0 || phase - kept.at(-1)! > 64 * Number.EPSILON)
      kept.push(phase);
  return kept;
}
