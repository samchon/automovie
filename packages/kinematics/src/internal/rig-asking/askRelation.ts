import type { IAutoMovieResolvedRig, IAutoMovieRigRange, IAutoMovieStagingResult } from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import type { AutoMovieKinematicsRigAsking } from "../../services/AutoMovieKinematicsRigAsking";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IRelationAsk } from "./IRelationAsk";
import type { IRelationFinding } from "./IRelationFinding";
import type { IRelationGroup } from "./IRelationGroup";
import type { IRelationTask } from "./IRelationTask";
import { answerRelation } from "./answerRelation";
import { groupPairs } from "./groupPairs";
import { linkPieces } from "./linkPieces";
import { proveGroup } from "./proveGroup";
import { provenRange } from "./provenRange";

/**
 * Prove one relation, and where only one coordinate counts, find how far it holds.
 *
 * Where the relation fails somewhere, its proven range comes from a second proof that
 * grants half of the tolerance. The other half is left for whoever asks that range
 * again, because its poses are other ones.
 *
 * Only the solids of this relation are prepared, so one that has no size takes no other
 * relation with it.
 *
 * @param ranges The range of each coordinate, narrowed by the request.
 * @param most Greatest number of poses for both proofs together.
 * @param errors Receives what keeps the relation or a part of it from being tested.
 */
export function askRelation(
  rig: IAutoMovieResolvedRig,
  ask: IRelationAsk,
  ranges: readonly IAutoMovieRigRange[],
  most: number,
  errors: StagedFinding[],
): AutoMovieKinematicsRigAsking.IAnswer {
  if (ask.missing !== null) return answerRelation(rig, ask, [], null);
  const { links, numbers } = linkPieces(rig, [ask]);
  const bodies: IAutoMovieStagingResult<AutoMoviePhysicsClearancePreparing.IPrepared> = AutoMoviePhysicsClearancePreparing.prepare({ links });
  if (!bodies.success) {
    errors.push(...bodies.errors);
    return answerRelation(rig, { ...ask, missing: bodies.errors.map(({ reason }) => reason).join(" ") }, [], null);
  }
  const { tolerance } = ask;
  const task: IRelationTask = { rig, ask, ranges, bodies: bodies.value, numbers };
  const groups: readonly IRelationGroup[] = groupPairs(task, errors);
  let left: number = most;
  const first: readonly IRelationFinding[] = prove(tolerance);
  let proven: AutoMovieKinematicsRigAsking.IWithin | null = provenRange(rig, first);
  if (proven !== null && first.some(({ answer }) => answer!.type !== "clear")) proven = provenRange(rig, prove(tolerance / 2));
  return answerRelation(rig, ask, first, proven);

  function prove(slack: number): readonly IRelationFinding[] {
    const findings: IRelationFinding[] = [];
    for (const group of groups) {
      const { pairs, coordinates, box } = group;
      const none = { coordinates, box: null, resolution: new Float64Array(0), answer: null };
      if ("missing" in box) {
        for (const pair of pairs) findings.push({ ...none, pair, spent: false, untested: box.untested, doubt: `Missing: ${box.missing}` });
        continue;
      }
      if (left < 1) {
        for (const pair of pairs) findings.push({ ...none, pair, spent: true, untested: false, doubt: `The ${most} poses were used up.` });
        continue;
      }
      const proof: ReturnType<typeof proveGroup> = proveGroup(task, group, box, slack, left);
      if (!proof.success) {
        errors.push(...proof.errors);
        for (const pair of pairs) findings.push({ ...none, pair, spent: false, untested: true, doubt: proof.errors.map(({ reason }) => reason).join(" ") });
        continue;
      }
      left -= proof.value.placed;
      findings.push(...proof.value.findings);
    }
    return findings;
  }
}
