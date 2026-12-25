import type { IOpenedLeg } from "../leg-solving/IOpenedLeg";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILaidRun } from "../piece-joining/ILaidRun";
import type { ILooseLeg } from "./ILooseLeg";
import type { ILooseRun } from "./ILooseRun";
import { continueRuns } from "./continueRuns";
import { looseKey } from "./looseKey";

/**
 * List every request of a plan with the runs that one leg has given it.
 *
 * What the legs before have finished is no run of this one, although it lies in the same movement.
 */
export function legsOfRuns(
  { staging, schedule: { seconds }, requests, begin }: Pick<ITimed, "staging" | "schedule" | "requests" | "begin">,
  laid: readonly ILaidRun[],
  leg: Pick<IOpenedLeg, "loose"> | null,
): readonly ILooseLeg[] {
  const earlier: ReadonlySet<ILooseRun> = new Set(
    (leg?.loose ?? []).flatMap(({ runs }) => runs),
  );
  const second: number = seconds[begin]!;
  return requests.map((request): ILooseLeg => {
    const members: string = looseKey(staging, request);
    const [start, end]: readonly [number, number] = [
      seconds[request.from]!,
      seconds[request.to]!,
    ];
    return {
      request,
      before: leg === null || second < start
        ? null
        : continueRuns(leg.loose, request, second),
      runs: laid.flatMap(
        (one) => (one.members === members && !earlier.has(one.run) && start <= one.run.interval.start && one.run.interval.end <= end
          ? [one.run]
          : []),
      ),
    };
  });
}
