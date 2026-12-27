import type {
  IAutoMovieRigRange,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import type { AutoMovieKinematicsRigAsking } from "../../services/AutoMovieKinematicsRigAsking";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IRelationAsk } from "./IRelationAsk";
import { askRelation } from "./askRelation";
import { narrowRanges } from "./narrowRanges";
import { readRigRelations } from "./readRigRelations";
import { refuseAsking } from "./refuseAsking";

/** Answer every relation, and name everything in the request that could not be taken as it stands. */
export function askRig(
  { rig, relations, within, most }: AutoMovieKinematicsRigAsking.IProps,
): IAutoMovieStagingResult<Answers, Answers> {
  const errors: StagedFinding[] = [];
  const poses: number = most >= 1
    ? Math.min(Math.floor(most), Number.MAX_SAFE_INTEGER)
    : 1;
  if (poses !== most)
    errors.push(refuseAsking(["most"], {
      kind: "range", value: most, expected: "A whole number from 1",
      reason: `A relation may take ${most} poses. Each one is given ${poses}.`,
      fix: "State a whole number of poses.",
    }));
  const ranges: readonly IAutoMovieRigRange[] = narrowRanges(
    rig,
    within ?? [],
    errors,
  );
  const asks: readonly IRelationAsk[] = readRigRelations(
    rig,
    relations ?? rig.rig.relations ?? [],
    errors,
  );
  const prepare = asks.length > 1
    ? AutoMoviePhysicsClearancePreparing.prepareSelections()
    : AutoMoviePhysicsClearancePreparing.prepare;
  const answers: Answers = asks.map((ask, index) => {
    const found: StagedFinding[] = [];
    const answer: AutoMovieKinematicsRigAsking.IAnswer = askRelation(rig, ask, ranges, poses, found, prepare);
    // The services that prove a relation number its pieces among themselves, which nobody can look up.
    for (const one of found)
      errors.push(one.producer === OWN ? one : { ...one, segments: ["relations", index] });
    return answer;
  });
  return answerWith(answers, errors);
}

type Answers = readonly AutoMovieKinematicsRigAsking.IAnswer[];

/** Producer of the findings that name a place of the request already. */
const OWN: string = "AutoMovieKinematicsRigAsking.ask";
