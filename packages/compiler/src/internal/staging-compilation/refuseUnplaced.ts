import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IMovement } from "./IMovement";
import type { IPosedTarget } from "./IPosedTarget";
import type { ITimed } from "./ITimed";
import { rootSections } from "./rootSections";
import { stagingFinding } from "./stagingFinding";

/**
 * Refuse every body of one step whose root has no place at its first second.
 *
 * A start gives one, and so does a base, a way, a relation that holds the root whole, its
 * mass, or a pose that was solved at that second.
 *
 * @param led Times in which the mass moves the root.
 */
export function refuseUnplaced(
  timed: ITimed,
  step: number,
  led: readonly IMovement.ILed[],
  targets: readonly IPosedTarget[],
): IAutoMovieStagingResult<null> {
  const { staging, schedule, steps } = timed;
  const errors: ReturnType<typeof stagingFinding>[] = [];
  for (const { body, interval, by } of rootSections(timed, true)) {
    const { id, start, from } = staging.bodies[body]!;
    const first: number = schedule.seconds[from]!;
    if (start !== null || by !== "rest" || interval.start !== first) continue;
    if (!steps[step]!.stretches.some((one) => one.body === body && schedule.seconds[one.from] === first)) continue;
    if (led.some((one) => one.body === body && one.interval.start === first)) continue;
    if (targets.some(({ second, laid }) => second === first && laid.some((one) => one.body === body && one.root))) continue;
    errors.push(
      stagingFinding({
        kind: "missing",
        segments: ["bodies", body, "start"],
        value: null,
        expected: "A place of the root at the first second of the body",
        reason: `Nothing says where ${id} is at ${first} s. It has no start, and no statement of that second places its root.`,
        fix: "Give it a start, or a goal for its root at that second.",
      }),
    );
  }
  return errors.length === 0 ? { success: true, value: null } : { success: false, value: null, errors };
}
