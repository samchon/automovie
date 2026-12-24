import { AutoMovieGeometryPhysics as Geometry } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerVerdict,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import { AutoMoviePhysicsClearance as Clearance } from "@automovie/physics";

import { motionFinding } from "../motion/motionFinding";
import type { IClearanceBody } from "./IClearanceBody";

/** Check each exact knot and both adjacent paths, including the terminal pose. */
export function certifyPassage(
  reader: Reader,
  row: Reader.IAction,
  index: number,
  interval: IAutoMovieMotionInterval,
  gap: number,
  actor: IClearanceBody,
  obstacle: IClearanceBody,
): IAutoMovieResult<true, IAutoMovieCompilerFinding, null> {
  const keys: Set<number> = new Set([interval.start, interval.end]);
  for (
    const time of
    [...actor.times, ...obstacle.times, ...row.instants.map((
    anchor,
  ) => anchor.filmSecond)]
  )
    if (interval.start < time && time < interval.end) keys.add(time);
  const times: number[] = [...keys].sort((a, b) => a - b);
  const query: ReturnType<typeof Geometry.preparePhysicalShapeGjk> = Geometry.preparePhysicalShapeGjk();
  let unknown: IAutoMovieCompilerFinding | undefined;
  for (const [i, time] of times.entries()) {
    const at: IAutoMovieCompilerFinding | null = check(time, time);
    if (at) return { success: false, value: null, errors: [at] };
    const next: number | undefined = times[i + 1];
    if (next === undefined) continue;
    const span: IAutoMovieCompilerFinding | null = check(time, next);
    if (span) return { success: false, value: null, errors: [span] };
  }
  return unknown
    ? { success: false, value: null, errors: [unknown] }
    : { success: true, value: true };

  function check(start: number, end: number): IAutoMovieCompilerFinding | null {
    const a: number | null = start === end ? 0 : actor.speed(start, end);
    const b: number | null = start === end ? 0 : obstacle.speed(start, end);
    const stationary: boolean = a === 0 && b === 0;
    let missing: string | undefined;
    let witness: Reader.IInstant | undefined;

    // hpp-core bc815168 src/continuous-validation/body-pair-collision.cc:65-128,
    // tests/test-continuous-validation.cc:134-218. The minimum over all pairs
    // moves no faster than the sum of the two material speed bounds. Supply
    // the enclosed lower distance directly, with no further error subtraction.
    const verdict: IAutoMovieCompilerVerdict = Clearance.certify(start, end, a, b,
      stationary ? 0 : gap, 0, (filmSecond): number | null => {
        const instant: Reader.IInstant = start === end || (filmSecond !== start && filmSecond !== end)
          ? { filmSecond } : { filmSecond, side: filmSecond === start ? "right" : "left" };
        const sample: ReturnType<Reader["read"]> = reader.read(instant);
        if (!sample.success) {
          missing = sample.errors[0]?.reason;
          return null;
        }
        const left: ReturnType<IClearanceBody["read"]> = actor.read(instant, sample.value);
        if (!left?.length) {
          missing = "Missing posed collision geometry for " + actor.id + ".";
          return null;
        }
        let minimum: number = Infinity;
        if (obstacle.distance) {
          for (const x of left) {
            const pair = obstacle.distance(x, instant, sample.value);
            if (!pair) {
              missing = "Missing posed obstacle geometry for " + obstacle.id + ".";
              return null;
            }
            const { lower, upper } = pair;
            if (upper <= 0 || upper < gap) {
              witness = instant;
              // At rest the certificate tests the sign after the gap check.
              return stationary ? upper - gap : upper;
            }
            minimum = Math.min(minimum, lower);
          }
        } else {
          const right: ReturnType<IClearanceBody["read"]> = obstacle.read(instant, sample.value);
          if (!right?.length) {
            missing = "Missing posed collision geometry for " + obstacle.id + ".";
            return null;
          }
          for (const x of left) for (const y of right) {
            // FCL ae86ecde gjk-inl.h:144-147, test_gjk_libccd-inl_signed_distance.cpp:152-229.
            // Only an upper bound witnesses contact. A lower bound equal to a
            // positive gap suffices at rest, but gives no strict time radius.
            const { lower, upper } = query(x, y);
            if (upper <= 0 || upper < gap) {
              witness = instant;
              // At rest the certificate tests the sign after the gap check.
              return stationary ? upper - gap : upper;
            }
            minimum = Math.min(minimum, lower);
          }
        }
        return minimum > gap || (stationary && minimum === gap && gap > 0) ? minimum : null;
      });
    if (verdict.type === "proof") return null;
    const violation: boolean = verdict.type === "violation";
    const finding: IAutoMovieCompilerFinding = {
      ...motionFinding("motion.clearance", violation ? "clearance" : "uncertain",
        ["performers", row.performer, "actions", row.action, "parts", index],
        [start, end, gap],
        "strict separation from " + obstacle.id + " throughout the interval [start, end] at the requested gap",
        verdict.type === "undecided" ? (missing ?? verdict.reason) : "The body touches or comes too close to the obstacle" +
          (witness ? " at " + witness.filmSecond + " seconds (" + (witness.side ?? "sample") + ")." : "."),
        "Adjust the passage or supply continuous motion and complete collision shapes."),
      verdict,
    };
    if (violation) return finding;
    unknown ??= finding;
    return null;
  }
}
