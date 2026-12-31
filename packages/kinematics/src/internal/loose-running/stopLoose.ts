import { findingsOf } from "../finding-placing/findingsOf";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseCourse } from "./ILooseCourse";
import type { ILooseRequest } from "./ILooseRequest";
import type { ILooseRun } from "./ILooseRun";
import { looseKey } from "./looseKey";
import { simulateLoose } from "./simulateLoose";

/**
 * Let everything that moves by itself have a run that ends at a second.
 *
 * A later run goes on from the end of an earlier one and never from its middle, so what lies across
 * the second is run again up to it. What is played before the second is then the run that ends there.
 *
 * @param movement The movement. What leads the runs is finished in it up to the second.
 * @param requests The requests of the plan.
 * @param begun The key of the moment that began the leg, or `null` at the begin of the staging.
 */
export function stopLoose(
  timed: ITimed,
  movement: Pick<IMovement, "pieces">,
  loose: readonly ILooseCourse[],
  requests: readonly ILooseRequest[],
  second: number,
  begun: string | null,
): readonly ILooseCourse[] {
  let byMembers: Map<string, ILooseRequest> | undefined;
  return loose.map((course) => {
    const ended: ILooseRun[] = [];
    let across: ILooseRun | undefined;
    for (let i: number = 0; i < course.runs.length; ++i) {
      const run: ILooseRun = course.runs[i]!;
      if (run.interval.end <= second) ended.push(run);
      else if (across === undefined && run.interval.start < second && second < run.interval.end)
        across = run;
    }
    if (across === undefined) return { ...course, stopped: ended };
    // The same members can be released again. Only their request across
    // this cut can have produced the crossing run.
    if (byMembers === undefined) {
      byMembers = new Map();
      const { seconds } = timed.schedule;
      for (const one of requests) {
        if (seconds[one.from]! < second && second < seconds[one.to]!) {
          const key: string = looseKey(timed.staging, one);
          if (!byMembers.has(key)) byMembers.set(key, one);
        }
      }
    }
    const request: ILooseRequest | undefined = byMembers.get(course.members);
    if (request === undefined) return { ...course, stopped: ended };
    const answer = simulateLoose(
      timed, movement, request, second, ended.at(-1) ?? course.before, begun ?? "", across.interval.start,
    );
    const findings = findingsOf(answer);
    const last: ILooseRun = findings.length === 0 ? answer.value : { ...answer.value, findings };
    return { ...course, stopped: [...ended, last] };
  });
}
