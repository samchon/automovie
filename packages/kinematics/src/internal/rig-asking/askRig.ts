import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieRigRange,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import type { AutoMovieKinematicsRigAsking } from "../../services/AutoMovieKinematicsRigAsking";
import type { IRelationAsk } from "./IRelationAsk";
import { askRelation } from "./askRelation";
import { linkPieces } from "./linkPieces";
import { narrowRanges } from "./narrowRanges";
import { readRigRelations } from "./readRigRelations";
import { refuseAsking } from "./refuseAsking";

/** Answer each relation, or name everything that makes the request no request. */
export function askRig({
  rig, relations, within, most,
}: AutoMovieKinematicsRigAsking.IProps): IAutoMovieStagingResult<readonly AutoMovieKinematicsRigAsking.IAnswer[]> {
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  if (!(most >= 1) || most % 1 !== 0)
    errors.push(refuseAsking(["most"], {
      kind: "range", value: most, expected: "A whole number from 1",
      reason: `A relation may take ${most} poses, and each proof needs one at least.`,
      fix: "State a whole number of poses.",
    }));
  const ranges: readonly IAutoMovieRigRange[] = narrowRanges(rig, within ?? [], errors);
  const asks: readonly IRelationAsk[] = readRigRelations(rig, relations ?? rig.rig.relations ?? [], errors);
  if (errors.length > 0) return { success: false, value: null, errors };

  const { links, numbers } = linkPieces(rig, asks);
  const bodies: IAutoMovieStagingResult<AutoMoviePhysicsClearancePreparing.IPrepared> = AutoMoviePhysicsClearancePreparing.prepare({ links });
  if (!bodies.success) return bodies;
  const answers: AutoMovieKinematicsRigAsking.IAnswer[] = [];
  for (const ask of asks) {
    const answer: IAutoMovieStagingResult<AutoMovieKinematicsRigAsking.IAnswer> = askRelation({ rig, ask, ranges, bodies: bodies.value, numbers }, most);
    if (answer.success) answers.push(answer.value);
    // Several relations may stand on the same slide without a range.
    else errors.push(...answer.errors.filter(({ value }) => !errors.some((known) => known.value === value)));
  }
  return errors.length > 0 ? { success: false, value: null, errors } : { success: true, value: answers };
}
