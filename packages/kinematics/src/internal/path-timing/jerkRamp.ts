import type { IJerkCourse } from "./IJerkCourse";
import type { IStraightLimits } from "./IStraightLimits";

/**
 * The shortest change from one speed to another, without acceleration at both ends.
 *
 * The acceleration grows evenly to the limit or as far as the change needs, stays there
 * and falls evenly. It is the same forward and back, so the mean speed is the middle of
 * both speeds, and that gives the way.
 */
export function jerkRamp(
  from: number,
  to: number,
  { gain, braking, jerk }: Pick<IStraightLimits, "gain" | "braking" | "jerk">,
): IJerkCourse {
  const change: number = Math.abs(to - from);
  if (change === 0) return { seconds: 0, way: 0, segments: [] };
  const pull: number = to > from ? gain : braking;
  const reaches: boolean = change * jerk > (pull * pull);
  const edge: number = reaches ? pull / jerk : Math.sqrt(change / jerk);
  const even: number = reaches ? change / pull - edge : 0;
  const push: number = to > from ? jerk : -jerk;
  const seconds: number = 2 * edge + even;
  return {
    seconds,
    way: (seconds * (from + to)) / 2,
    segments: [
      { seconds: edge, acceleration: 0, jerk: push },
      { seconds: even, acceleration: push * edge, jerk: 0 },
      { seconds: edge, acceleration: push * edge, jerk: -push },
    ],
  };
}
