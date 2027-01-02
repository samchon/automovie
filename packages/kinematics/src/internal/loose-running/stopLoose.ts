import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseCourse } from "./ILooseCourse";
import type { ILooseRequest } from "./ILooseRequest";
import type { ILooseRun } from "./ILooseRun";

/**
 * Keep only loose runs that already ended by `second` without invoking dynamics simulation.
 */
export function stopLoose(
  _timed: ITimed,
  _movement: Pick<IMovement, "pieces">,
  loose: readonly ILooseCourse[],
  _requests: readonly ILooseRequest[],
  second: number,
  _begun: string | null,
): readonly ILooseCourse[] {
  return loose.map((course) => {
    const ended: ILooseRun[] = [];
    for (let i: number = 0; i < course.runs.length; ++i) {
      const run: ILooseRun = course.runs[i]!;
      if (run.interval.end <= second) ended.push(run);
    }
    return { ...course, stopped: ended };
  });
}
