import {
  IAutoMovieCompiledInstanceSet,
  IAutoMovieSubjectDescription,
  IAutoMovieSubjectDiffFanout,
} from "@automovie/interface";

import { memberSummary } from "../subject-description/memberSummary";
import type { IModelUsage } from "./IModelUsage";
import type { IRevision } from "./IRevision";
import { changedPrototypeSelections } from "./changedPrototypeSelections";
import { usageOf } from "./usageOf";

export function fanoutOf(
  description: IAutoMovieSubjectDescription,
  previous: IAutoMovieSubjectDescription | null,
  next: IAutoMovieSubjectDescription | null,
  before: IRevision,
  after: IRevision,
): IAutoMovieSubjectDiffFanout {
  if (description.kind === "instance-set") {
    const from: IAutoMovieCompiledInstanceSet | undefined = before.sets.get(
      description.id,
    );
    const to: IAutoMovieCompiledInstanceSet | undefined = after.sets.get(
      description.id,
    );
    return {
      elements: 0,
      instances: 0,
      instanceSets: memberSummary([], 0),
      prototypeChanges:
        previous !== null &&
        next !== null &&
        from !== undefined &&
        to !== undefined
          ? changedPrototypeSelections(from, to)
          : 0,
    };
  }
  if (description.kind !== "prototype" && description.kind !== "part")
    return {
      elements: 0,
      instances: 0,
      instanceSets: memberSummary([], 0),
      prototypeChanges: 0,
    };
  const usage: IModelUsage | undefined = usageOf(
    next !== null ? after : before,
  ).get(description.model!);
  return {
    elements: usage?.elements ?? 0,
    instances: usage?.instances ?? 0,
    instanceSets: memberSummary(usage?.sets ?? [], 0),
    prototypeChanges: 0,
  };
}
