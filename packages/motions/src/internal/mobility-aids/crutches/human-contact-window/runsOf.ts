import type { IRun as IHumanContactWindowRun } from "./IRun";

/**
 * The runs of consecutive samples in contact.
 */
export function runsOf(states: readonly boolean[]): IHumanContactWindowRun[] {
  const runs: IHumanContactWindowRun[] = [];
  for (let first: number = 0; first < states.length; ++first) {
    if (!states[first]) continue;
    let last: number = first;
    while (states[last + 1]) ++last;
    runs.push({ first, last });
    first = last;
  }
  return runs;
}
