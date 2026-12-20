import { AutoMovieGeometrySolidVector, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanWebCurve,
} from "@automovie/interface";

import { HUMAN_WEB_CURVE_LEVEL } from "./HUMAN_WEB_CURVE_LEVEL";
import { HUMAN_WEB_CURVE_LEVEL_SAMPLES } from "./HUMAN_WEB_CURVE_LEVEL_SAMPLES";
import { HUMAN_WEB_CURVE_STEPS } from "./HUMAN_WEB_CURVE_STEPS";

/**
 * A curve read by its depth along a direction from its start: the point where
 * it first reaches a depth, so a web's rows are level sets of that depth. A
 * curve that leaves its start across the direction (a saddle's own column)
 * reaches its first depths at their square root. Past its ends it runs on
 * along its end tangents.
 *
 * The level's root keeps its own Illinois loop rather than
 * `AutoMovieGeometryMath.bracketedCrossing`, deliberately: a reading is the
 * curve's point, so the loop stops once that point's depth lies within
 * `HUMAN_WEB_CURVE_LEVEL` of the goal and returns the point it already
 * evaluated, where the engine stops on the bracket's width and returns the
 * bracket, which would cost another curve evaluation per level.
 */
export function humanWebCurveSampled(
  curve: IAutoMovieHumanWebCurve.SampledCurve,
  direction: AutoMovieVector3Tuple,
): IAutoMovieHumanWebCurve.SampledResult {
  const samples: AutoMovieVector3Tuple[] = Array.from(
    { length: HUMAN_WEB_CURVE_LEVEL_SAMPLES + 1 },
    (_: unknown, i: number): AutoMovieVector3Tuple =>
      curve(i / HUMAN_WEB_CURVE_LEVEL_SAMPLES),
  );
  const start: AutoMovieVector3Tuple = samples[0]!;
  const depth: number[] = samples.map((p: AutoMovieVector3Tuple): number =>
    AutoMovieGeometrySolidVector.dot(
      AutoMovieGeometrySolidVector.sub(p, start),
      direction,
    ),
  );
  // Depth never falls back along a column: hold its running maximum.
  for (let i: number = 1; i <= HUMAN_WEB_CURVE_LEVEL_SAMPLES; i++)
    depth[i] = Math.max(depth[i]!, depth[i - 1]!);
  const end: number = depth[HUMAN_WEB_CURVE_LEVEL_SAMPLES]!;
  function along(i: number, j: number): AutoMovieVector3Tuple {
    return AutoMovieGeometryVector3.normalizeTuple(
      AutoMovieGeometrySolidVector.sub(samples[j]!, samples[i]!),
    );
  }
  return (goal: number): AutoMovieVector3Tuple => {
    if (goal <= 0) return start;
    if (goal >= end) {
      const t: AutoMovieVector3Tuple = along(
        HUMAN_WEB_CURVE_LEVEL_SAMPLES - 1,
        HUMAN_WEB_CURVE_LEVEL_SAMPLES,
      );
      return AutoMovieGeometrySolidVector.add(
        samples[HUMAN_WEB_CURVE_LEVEL_SAMPLES]!,
        AutoMovieGeometrySolidVector.scale(
          t,
          (goal - end) /
            Math.max(0.2, AutoMovieGeometrySolidVector.dot(t, direction)),
        ),
      );
    }
    let lo: number = 0;
    let hi: number = HUMAN_WEB_CURVE_LEVEL_SAMPLES;
    while (hi - lo > 1) {
      const mid: number = (lo + hi) >> 1;
      if (depth[mid]! < goal) lo = mid;
      else hi = mid;
    }
    // The curve's own point at that depth between the two samples that
    // bracket it, by the Illinois rule on its parameter (regula falsi that
    // halves the stale end's value), so the reading is as smooth as the
    // curve and takes a few evaluations instead of forty.
    let a: number = lo / HUMAN_WEB_CURVE_LEVEL_SAMPLES;
    let b: number = hi / HUMAN_WEB_CURVE_LEVEL_SAMPLES;
    let fa: number =
      AutoMovieGeometrySolidVector.dot(
        AutoMovieGeometrySolidVector.sub(samples[lo]!, start),
        direction,
      ) - goal;
    let fb: number =
      AutoMovieGeometrySolidVector.dot(
        AutoMovieGeometrySolidVector.sub(samples[hi]!, start),
        direction,
      ) - goal;
    let side: number = 0;
    let point: AutoMovieVector3Tuple = samples[hi]!;
    for (let i: number = 0; i < HUMAN_WEB_CURVE_STEPS; i++) {
      const m: number = (a * fb - b * fa) / (fb - fa);
      point = curve(m);
      const fm: number =
        AutoMovieGeometrySolidVector.dot(
          AutoMovieGeometrySolidVector.sub(point, start),
          direction,
        ) - goal;
      if (Math.abs(fm) <= HUMAN_WEB_CURVE_LEVEL || b - a <= 1e-15) return point;
      if (fm < 0) {
        a = m;
        fa = fm;
        if (side === -1) fb /= 2;
        side = -1;
      } else {
        b = m;
        fb = fm;
        if (side === 1) fa /= 2;
        side = 1;
      }
    }
    return point;
  };
}
