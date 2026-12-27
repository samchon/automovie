import type { IAutoMovieStagingResult } from "@automovie/interface";

import { findingsOf } from "../finding-placing/findingsOf";
import { tellAt } from "../finding-placing/tellAt";
import type { IMovement } from "../leg-solving/IMovement";
import type { IOpenedLeg } from "../leg-solving/IOpenedLeg";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import type { ILaidRun } from "../piece-joining/ILaidRun";
import { momentKeys } from "../staging-opening/momentKeys";
import type { ILooseRequest } from "./ILooseRequest";
import type { ILooseRun } from "./ILooseRun";
import { bodiesOfRequest } from "./bodiesOfRequest";
import { continueRuns } from "./continueRuns";
import { loadRuns } from "./loadRuns";
import { looseKey } from "./looseKey";
import { simulateLoose } from "./simulateLoose";

/**
 * Run the loose things of one step behind the movement of the bodies that lead them, and lay each run into
 * the movement before the next one reads it.
 *
 * A run goes on from the one that ends where it begins. At the begin of a leg that is what the legs before
 * have finished. One that cannot be laid into the movement is told, and the next one goes on without it.
 *
 * @param movement The movement in which the bodies of the step are settled.
 * @param leg Where the leg begins, or `null` for a movement that goes on from nothing.
 */
export function playRuns(
  timed: ITimed,
  movement: IMovement,
  step: number,
  leg: Pick<IOpenedLeg, "loose"> | null,
): IMovement {
  const { passes, staging, schedule: { seconds }, steps, requests, begin } = timed;
  let played: IMovement = movement;
  let behind: string | undefined;
  for (const { request: number, from, to } of steps[step]!.runs) {
    const request: ILooseRequest = requests[number]!;
    const members: string = looseKey(staging, request);
    const start: number = Math.max(seconds[from]!, seconds[begin]!);
    let own: ILaidRun | undefined;
    for (let i: number = played.runs.length - 1; i >= 0; --i) {
      const laid: ILaidRun = played.runs[i]!;
      if (laid.members === members && laid.run.interval.end === start) {
        own = laid;
        break;
      }
    }
    const before: ILooseRun | null = own?.run ??
      (leg !== null && start === seconds[begin] ? continueRuns(leg.loose, request, start) : null);
    const answer: ReturnType<typeof simulateLoose> = simulateLoose(
      timed,
      played,
      request,
      seconds[to]!,
      before,
      begin === 0 ? "" : (behind ??= momentKeys(staging)[begin]!),
    );
    // A decision may replace this trial with a shorter run. Keep each finding
    // beside the curves it describes until the compiler selects the run.
    const findings = findingsOf(answer);
    const laid: ILaidRun = {
      members,
      run: findings.length === 0 ? answer.value : { ...answer.value, findings },
    };
    const next: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
      ...played,
      runs: [...played.runs, laid],
    });
    if (!next.success) {
      findings.forEach((finding) => passes.tell(finding));
      next.errors.forEach(
        tellAt(passes, ["bodies", bodiesOfRequest(request)[0]!]),
      );
      continue;
    }
    played = { ...next.value, outside: loadRuns(timed, next.value, [laid]) };
  }
  return played;
}
