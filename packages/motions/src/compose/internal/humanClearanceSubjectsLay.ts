import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanClearanceOwn,
} from "@automovie/interface";

import type { IHumanClearanceSubjectsLaid } from "./IHumanClearanceSubjectsLaid";
import { prepareHumanClearanceSubjectsEntity } from "./humanClearanceSubjectsEntity";
import { prepareHumanClearanceSubjectsObstacles } from "./humanClearanceSubjectsObstacles";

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
): (t: number) => IHumanClearanceSubjectsLaid {
  // The scene is asked for at the read, where a demand or a refusal stands.
  if (subject.type === "obstacles")
    return (t: number): IHumanClearanceSubjectsLaid => ({
      clear: [],
      external: prepareHumanClearanceSubjectsObstacles(context.obstacles())(t),
    });
  return prepareHumanClearanceSubjectsEntity(
    context,
    subject.type === "entity" ? subject.entity : subject.subject,
  );
}
