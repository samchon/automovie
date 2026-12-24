import type { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { INumberedTarget } from "./INumberedTarget";
import { tellApproach } from "./tellApproach";

/**
 * Keep the targets whose seconds rise. One that does not follow the one before it cannot be
 * met as well, so it is left out and told. So is a pose that does not lie between the two targets
 * whose way shall pass it.
 */
export function keepTargets(
  { start, targets }: AutoMovieKinematicsApproachLaying.IProps,
  findings: StagedFinding[],
): readonly INumberedTarget[] {
  const kept: INumberedTarget[] = [];
  for (const [number, target] of targets.entries()) {
    const before: number = kept.at(-1)?.second ?? start;
    if (target.second > before)
      kept.push({ ...target, number, through: keepThrough(target, number, before, findings) });
    else
      findings.push(tellApproach({
        kind: "conflict", value: target.second, expected: `A second behind ${before} s`,
        reason: `The target at ${target.second} s does not follow the one at ${before} s, so it is left out.`, fix: "Make one target of both, or meet it later.",
      }, number));
  }
  return kept;
}

function keepThrough(
  { second, through }: AutoMovieKinematicsApproachLaying.ITarget,
  number: number,
  before: number,
  findings: StagedFinding[],
): readonly AutoMovieKinematicsApproachLaying.IThrough[] {
  const kept: AutoMovieKinematicsApproachLaying.IThrough[] = [];
  for (const one of through) {
    const last: number = kept.at(-1)?.second ?? before;
    if (one.second > last && one.second < second) kept.push(one);
    else
      findings.push(tellApproach({
        kind: "conflict", value: one.second, expected: `A second between ${last} s and ${second} s`,
        reason: `The way to the target at ${second} s shall pass a pose at ${one.second} s, which does not lie on what is left of it. It goes without that pose.`, fix: "State the poses on a way in the order of their seconds.",
      }, number));
  }
  return kept;
}
