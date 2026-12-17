import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareViaPoints } from "../../pose/prepareViaPoints";

/**
 * Fit a continuous-rate pelvis offset. The limited Akima curve stays
 * between adjacent heights. Probes select additional keys only, they do
 * not certify the post-IK surface against the floor.
 */
export function prepareKneeOffsetCurve(
  marks: readonly number[],
  read: (time: number) => number,
  offset: number,
): IAutoMovieResult<{
  heightAt: (time: number) => number;
  knots: readonly number[];
}, IAutoMovieMotionError, null> {
  const values = new Map<number, number>();
  function at(t: number): number {
    const known: number | undefined = values.get(t);
    if (known !== undefined) return known;
    const measured: number = read(t);
    values.set(t, measured);
    return measured;
  }
  let times: number[] = [...marks];
  if (times.length === 1) {
    const value: number = at(times[0]!);
    return {
      success: true,
      value: { heightAt: (): number => value, knots: times },
    };
  }
  for (;;) {
    const curve = prepareViaPoints(
      times,
      times.map((t: number) => [at(t)]),
      times.map((_, i) => i === 0 || i === times.length - 1 ? "stop" : "pass"),
    );
    if (!curve.success) return curve;
    const height = (t: number): number => curve.value.at(t)[0]!;
    const next: number[] = [times[0]!];
    for (let i: number = 1; i < times.length; ++i) {
      const a: number = times[i - 1]!;
      const b: number = times[i]!;
      let worst: number = HUMAN_FOOT_BEARING / 3;
      let insert: number | undefined;
      for (const share of [0.25, 0.5, 0.75]) {
        const time: number = a + (b - a) * share;
        const error: number = Math.abs(height(time) - at(time));
        if (error > worst) {
          worst = error;
          insert = time;
        }
      }
      if (insert !== undefined) {
        if (b - a <= 1e-6 || !(a < insert && insert < b))
          return refuseHumanMotion({
            kind: "reach", axis: "knees", value: worst,
            reason: "the pelvis correction cannot follow the bearing at contact time resolution",
            fix: "keep the knee support continuous across the transition",
          }, offset + insert);
        next.push(insert);
      }
      next.push(b);
    }
    if (next.length === times.length)
      return { success: true, value: { heightAt: height, knots: times } };
    times = next;
  }
}
