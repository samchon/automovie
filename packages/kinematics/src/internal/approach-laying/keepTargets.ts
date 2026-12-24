import type { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { INumberedTarget } from "./INumberedTarget";
import { tellApproach } from "./tellApproach";

/**
 * Keep the targets whose seconds rise. One that does not follow the one before it cannot be
 * met as well, so it is left out and told.
 */
export function keepTargets({ start, targets }: AutoMovieKinematicsApproachLaying.IProps, findings: StagedFinding[]): readonly INumberedTarget[] {
  const kept: INumberedTarget[] = [];
  for (const [number, target] of targets.entries()) {
    const before: number = kept.at(-1)?.second ?? start;
    if (target.second > before) kept.push({ ...target, number });
    else
      findings.push(tellApproach({
        kind: "conflict", value: target.second, expected: `A second behind ${before} s`,
        reason: `The target at ${target.second} s does not follow the one at ${before} s, so it is left out.`, fix: "Make one target of both, or meet it later.",
      }, number));
  }
  return kept;
}
