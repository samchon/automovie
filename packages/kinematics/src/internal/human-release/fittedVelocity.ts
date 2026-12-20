import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IReleaseSwing } from "./IReleaseSwing";

// Drake a09e1934 common/trajectories/piecewise_polynomial.cc:1235-1284,
// test/piecewise_polynomial_generation_test.cc:696-712. Four displayed
// positions determine the delivery cubic. Differentiate its Newton form
// at the incoming endpoint, using the actual represented spacings.
// The Hermite value and derivative checks use the same absolute numerical
// precision as the spline test at lines 469-486, in metres and m/s here.
export function fittedVelocity(
  reader: Reader,
  swing: IReleaseSwing,
): IAutoMovieResult<Vector, IAutoMovieCompilerFinding, null> {
  const { prop, centre, delivery: a, time: d, track } = swing;
  const step: number = (d - a) / 3;
  const b: number = a + step;
  const c: number = d - step;
  const path = [track.performer, track.action, prop];
  if (!(a < b && b < c && c < d))
    return motionFailure("motion.release", "timing", prop, "four distinct times on the delivery cubic",
      "The film clock cannot distinguish the fitted positions.", path);
  const grips = reader.custody.filter((row) => row.prop === prop && row.interval.start < d && row.interval.end > a);
  const grip = grips[0];
  if (grips.length !== 1 || !grip || grip.interval.start > a || grip.interval.end !== d ||
      grip.moving || grip.carrier !== track.performer || grip.site !== (track.limb === "rightArm" ? "gripRight" : "gripLeft"))
    return motionFailure("motion.release", "conflict", prop, "one rigid grip until release",
      "The fitted arm no longer carries the prop through the delivery.", path);
  const precision: number = 1e-8;
  const points: Vector[] = [];
  for (const filmSecond of [a, b, c, d]) {
    const frame = reader.prop(prop, { filmSecond, side: filmSecond === d ? "left" : "right" });
    if (!frame.success) return motionFailure("motion.release", "reference", prop,
      "a fitted prop throughout delivery", frame.errors[0]!.reason, path);
    const point = Rigid.preparePoint(frame.value)(centre);
    const error: number = V.distance(point, swing.position(filmSecond));
    if (!(error <= precision)) return motionFailure("motion.release", "reach", error,
      "the delivery cubic in world metres", "The fitted material point misses the swing.", path);
    points.push(point);
  }
  function rate(axis: keyof Vector): number {
    const ab = (points[1]![axis] - points[0]![axis]) / (b - a);
    const bc = (points[2]![axis] - points[1]![axis]) / (c - b);
    const cd = (points[3]![axis] - points[2]![axis]) / (d - c);
    const abc = (bc - ab) / (c - a);
    const bcd = (cd - bc) / (d - b);
    return cd + (d - c) * (bcd + (d - b) * (bcd - abc) / (d - a));
  }
  const velocity: Vector = { x: rate("x"), y: rate("y"), z: rate("z") };
  const error: number = V.distance(velocity, swing.velocity);
  return error <= precision ? { success: true, value: velocity }
    : motionFailure("motion.release", "reach", error, "the requested incoming velocity in m/s",
      "The fitted grip does not deliver the required velocity.", path);
}
