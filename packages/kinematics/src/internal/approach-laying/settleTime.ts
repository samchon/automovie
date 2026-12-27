import type { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { INumberedTarget } from "./INumberedTarget";
import { settlePeak } from "./settlePeak";
import { tellApproach } from "./tellApproach";

/**
 * Take the time of a movement as it was stated, or the nearest one that a movement can have.
 *
 * @param target The target to which it goes.
 * @param start Second at which the whole way begins.
 * @param before Second of the target before, or `start`.
 * @param last Whether no other target follows.
 */
export function settleTime(
  { begin, peak, share, least, stop }: AutoMovieKinematicsApproachLaying.ITime,
  { number, second }: INumberedTarget,
  { start, before, last }: { readonly start: number; readonly before: number; readonly last: boolean },
  findings: StagedFinding[],
): AutoMovieKinematicsApproachLaying.ITime {
  const tell = (
    kind: "conflict" | "range",
    value: number,
    expected: string,
    reason: string,
    fix: string,
  ): void => {
    findings.push(tellApproach({ kind, value, expected, reason, fix }, number));
  };
  let [begins, met, stops] = [begin, share, stop];
  if (!(begin >= start && begin < second)) {
    begins = begin < start ? start : before;
    tell(
      "conflict",
      begin,
      `A begin from ${start} s on and before ${second} s`,
      `A movement to the target at ${second} s begins at ${begin} s. It is laid from ${begins} s on.`,
      "Begin it later, or meet the target later.",
    );
  }
  if (share !== null && !(share > 0 && share <= 1)) {
    met = share > 1 ? 1 : null;
    tell(
      "range",
      share,
      "A share above 0 and up to 1",
      `The target at ${second} s shall be met at a share of ${share} of its movement. ${met === null ? "Its speed decides the share." : "It is met at its end."}`,
      "State a share up to 1.",
    );
  }
  if (stop !== null && !last) {
    stops = null;
    tell(
      "conflict",
      stop,
      "A stop at the last target alone",
      `The target at ${second} s has a stop, and another target follows it. The movement goes on to that one.`,
      "Begin a new list of targets behind the stop.",
    );
  } else if (stop !== null && !(stop > 0)) {
    stops = null;
    tell(
      "range",
      stop,
      "Seconds above 0",
      `The stop behind the target at ${second} s has no seconds. The movement runs out by itself.`,
      "State the seconds that it takes.",
    );
  }
  return {
    begin: begins,
    peak: settlePeak(peak, number, findings),
    share: met,
    ...(least === undefined ? {} : { least }),
    stop: stops,
  };
}
