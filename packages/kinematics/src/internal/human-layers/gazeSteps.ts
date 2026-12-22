import type { IAutoMovieRandom } from "@automovie/interface";

import type { IStep } from "./IStep";

/**
 * Seconds of a jump of the eyes, and those each of its degrees adds: the line of
 * Carpenter 1988, Movements of the Eyes, 2nd ed.
 */
const JUMP: { readonly least: number; readonly degree: number } = { least: 0.021, degree: 0.0022 };

/** The jumps of a gaze that wanders about the point it rests on, as steps in degrees. */
export function gazeSteps(
  { start, end, reach, pause, random }: gazeSteps.IProps,
): { readonly down: readonly IStep[]; readonly left: readonly IStep[] } {
  const down: IStep[] = [];
  const left: IStep[] = [];
  let pitch: number = 0;
  let yaw: number = 0;
  let second: number = start;
  for (let i = 0; ; i += 3) {
    second += pause[0] + (pause[1] - pause[0]) * random.float(i);
    // Every point of the ring is as likely as another.
    const radius: number = Math.sqrt(reach[0] ** 2 + (reach[1] ** 2 - reach[0] ** 2) * random.float(i + 1));
    const angle: number = 2 * Math.PI * random.float(i + 2);
    const goal: readonly [number, number] = [radius * Math.sin(angle), radius * Math.cos(angle)];
    const stop: number = second + JUMP.least + JUMP.degree * Math.hypot(goal[0] - pitch, goal[1] - yaw);
    if (stop > end) return { down, left };
    down.push({ start: second, end: stop, change: goal[0] - pitch });
    left.push({ start: second, end: stop, change: goal[1] - yaw });
    [pitch, yaw] = goal;
    second = stop;
  }
}

export namespace gazeSteps {
  export interface IProps {
    readonly start: number;
    readonly end: number;

    /** The least and the greatest angle from the point it rests on, degrees. */
    readonly reach: readonly [number, number];

    /** The least and the greatest seconds between two jumps. */
    readonly pause: readonly [number, number];
    readonly random: IAutoMovieRandom;
  }
}
