import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanClearanceOwn,
} from "@automovie/interface";

import { prepareFirstHumanBinding } from "../../authoring/internal/prepareFirstHumanBinding";
import type { IHumanClearanceSubjectsLaid } from "./IHumanClearanceSubjectsLaid";
import { prepareHumanClearanceSubjectsEntity } from "./prepareHumanClearanceSubjectsEntity";
import {
  type IHumanClearanceObstacleReader,
  prepareHumanClearanceSubjectsObstacles,
} from "./humanClearanceSubjectsObstacles";

/*
 * A subject's colliders at a film second, split as the arm planner takes
 * them.
 * Parameter context: The occurrence's context.
 * Parameter subject: The subject, not the performer's own body.
 * Returns: The reader of the performer segments and the external shapes at a
 * film second. A read refuses as `framed`.
 */
export function prepareHumanClearanceSubjectsLay(
  context: IAutoMovieMotionHumanActionContext,
  subject: Exclude<
    IAutoMovieMotionHumanClearance.ISubject,
    IAutoMovieMotionHumanClearanceOwn
  >,
): () => IHumanClearanceSubjectReader {
  return prepareFirstHumanBinding((): IHumanClearanceSubjectReader => {
    if (subject.type !== "obstacles")
      return prepareHumanClearanceSubjectsEntity(
        context,
        subject.type === "entity" ? subject.entity : subject.subject,
      );
    const obstacles: IHumanClearanceObstacleReader =
      prepareHumanClearanceSubjectsObstacles(context.obstacles());
    return {
      profile: obstacles.profile,
      read: (t: number): IHumanClearanceSubjectsLaid => ({
        clear: [],
        external: obstacles.read(t),
      }),
    };
  });
}

export interface IHumanClearanceSubjectReader {
  /** Fixed shapes by their profile index, kept even if placements omit a bone. */
  profile?: IHumanClearanceObstacleReader["profile"];
  read: (t: number) => IHumanClearanceSubjectsLaid;
}
