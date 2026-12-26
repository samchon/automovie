import type {
  IAutoMovieConstructionLoft,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import { createNaturalSpline } from "../curve-interpolation/createNaturalSpline";
import { deriveNaturalSpline } from "../curve-interpolation/deriveNaturalSpline";
import { evaluateNaturalSpline } from "../curve-interpolation/evaluateNaturalSpline";
import type { ILoftLoop } from "./ILoftLoop";
import type { ILoftLoopCurve } from "./ILoftLoopCurve";
import type { IPreparedLoftLoop } from "./IPreparedLoftLoop";
import { readLoftLoop } from "./readLoftLoop";
import { shareLoftGuide } from "./shareLoftGuide";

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
  const read: ILoftLoop | string = readLoftLoop(loop);
  if (typeof read === "string") return read;
  const { stations, outlines, corners, knots } = read;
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
  const guides = read.guides.map((guide) => {
    const rows: [number, number, number][] = [
      ...stations.map((s): [number, number, number] => [s, 0, 0]),
      ...guide.points.map(({ station, point: [u, v] }): [number, number, number] => {
        const { p } = plain(station, guide.joint, guide.joint);
        return [station, u - p[0], v - p[1]];
      }),
    ].sort((a, b): number => a[0] - b[0]);
    return {
      guide,
      paths: ([1, 2] as const).map((k): IAutoMovieNaturalCubicSpline =>
        createNaturalSpline(
          rows.map((r): number => r[0]),
          rows.map((r): number => r[k]),
        ),
      ),
    };
  });
  return {
    corners,
    knots,
    at: (station: number, phase: number, within: number): ILoftLoopCurve => {
      const sum: ILoftLoopCurve = plain(station, phase, within);
      for (const { guide, paths } of guides) {
        const [step, slope, bend] = shareLoftGuide(guide, phase, within);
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
      return sum;
    },
  };
}
