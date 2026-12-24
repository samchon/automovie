import type { IAutoMovieRigRange, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsRigAsking } from "../../services/AutoMovieKinematicsRigAsking";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IRelationAsk } from "./IRelationAsk";
import { askRelation } from "./askRelation";
import { narrowRanges } from "./narrowRanges";
import { readRigRelations } from "./readRigRelations";
import { refuseAsking } from "./refuseAsking";

type Answers = readonly AutoMovieKinematicsRigAsking.IAnswer[];

/** Answer every relation, and name everything in the request that could not be taken as it stands. */
export function askRig({ rig, relations, within, most }: AutoMovieKinematicsRigAsking.IProps): IAutoMovieStagingResult<Answers, Answers> {
  const errors: StagedFinding[] = [];
  const poses: number = most >= 1 ? Math.min(Math.floor(most), Number.MAX_SAFE_INTEGER) : 1;
  if (poses !== most)
    errors.push(refuseAsking(["most"], {
      kind: "range", value: most, expected: "A whole number from 1",
      reason: `A relation may take ${most} poses. Each one is given ${poses}.`,
      fix: "State a whole number of poses.",
    }));
  const ranges: readonly IAutoMovieRigRange[] = narrowRanges(rig, within ?? [], errors);
  const asks: readonly IRelationAsk[] = readRigRelations(rig, relations ?? rig.rig.relations ?? [], errors);
  return answerWith(asks.map((ask) => askRelation(rig, ask, ranges, poses, errors)), errors);
}
