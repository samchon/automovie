import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsRigAsking } from "../../services/AutoMovieKinematicsRigAsking";
import type { IRelationFinding } from "./IRelationFinding";
import type { IRelationGroup } from "./IRelationGroup";
import type { IRelationTask } from "./IRelationTask";
import { answerRelation } from "./answerRelation";
import { groupPairs } from "./groupPairs";
import { proveGroup } from "./proveGroup";
import { provenRange } from "./provenRange";

/**
 * Prove one relation, and where only one coordinate counts, find how far it holds.
 *
 * Where the relation fails somewhere, its proven range comes from a second proof that
 * grants half of the tolerance. The other half is left for whoever asks that range
 * again, because its poses are other ones.
 *
 * @param most Greatest number of poses for both proofs together.
 */
export function askRelation(task: IRelationTask, most: number): IAutoMovieStagingResult<AutoMovieKinematicsRigAsking.IAnswer> {
  const { rig, ask } = task;
  const { tolerance } = ask;
  const groups: IAutoMovieStagingResult<readonly IRelationGroup[]> = groupPairs(task);
  if (!groups.success) return groups;
  let left: number = most;
  const first: IAutoMovieStagingResult<readonly IRelationFinding[]> = prove(groups.value, tolerance);
  if (!first.success) return first;
  let proven: AutoMovieKinematicsRigAsking.IWithin | null = provenRange(rig, first.value);
  if (proven !== null && first.value.some(({ answer }) => answer!.type !== "clear")) {
    const second: IAutoMovieStagingResult<readonly IRelationFinding[]> = prove(groups.value, tolerance / 2);
    if (!second.success) return second;
    proven = provenRange(rig, second.value);
  }
  return { success: true, value: answerRelation(rig, ask, first.value, proven) };

  function prove(asked: readonly IRelationGroup[], slack: number): IAutoMovieStagingResult<readonly IRelationFinding[]> {
    const findings: IRelationFinding[] = [];
    for (const group of asked) {
      const { pairs, coordinates, box } = group;
      if (typeof box === "string" || left < 1) {
        const doubt: string = typeof box === "string" ? `Missing: ${box}` : `The ${most} poses were used up.`;
        for (const pair of pairs) findings.push({ pair, coordinates, box: null, resolution: new Float64Array(0), answer: null, spent: typeof box !== "string", doubt });
        continue;
      }
      const proof: ReturnType<typeof proveGroup> = proveGroup(task, group, box, slack, left);
      if (!proof.success) return proof;
      left -= proof.value.placed;
      findings.push(...proof.value.findings);
    }
    return { success: true, value: findings };
  }
}
