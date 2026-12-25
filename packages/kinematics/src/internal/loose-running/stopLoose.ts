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
  return loose.map((course) => {
    const ended: readonly ILooseRun[] = course.runs.filter(({ interval }) => interval.end <= second);
    const across: ILooseRun | undefined = course.runs.find(({ interval }) => interval.start < second && second < interval.end);
    // Who runs together with others than before begins anew with them, so the request is the same one here.
    const request: ILooseRequest | undefined = requests.find((one) => looseKey(timed.staging, one) === course.members);
    if (across === undefined || request === undefined)
      return { ...course, stopped: ended };
    return { ...course, stopped: [...ended, simulateLoose(timed, movement, request, second, ended.at(-1) ?? course.before, begun ?? "").value] };
  });
}
