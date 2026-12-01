import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanClearanceOwn,
} from "@automovie/interface";

import type { IHumanClearanceSubjectsLaid } from "./IHumanClearanceSubjectsLaid";
import { humanClearanceSubjectsEntity } from "./humanClearanceSubjectsEntity";
import { humanClearanceSubjectsObstacles } from "./humanClearanceSubjectsObstacles";

/*
 * A subject's colliders at a film second, split as the arm planner takes
 * them.
 * Parameter context: The occurrence's context.
 * Parameter subject: The subject, not the performer's own body.
 * Parameter film: The film second.
 * Returns: The performer segments and the external shapes.
 * Refuses as `framed`.
 */
export function humanClearanceSubjectsLay(
  context: IAutoMovieMotionHumanActionContext,
  subject: Exclude<
    IAutoMovieMotionHumanClearance.ISubject,
    IAutoMovieMotionHumanClearanceOwn
  >,
  film: number,
): IHumanClearanceSubjectsLaid {
  if (subject.type === "obstacles")
    return { clear: [], external: humanClearanceSubjectsObstacles(context.obstacles(), film) };
  return humanClearanceSubjectsEntity(
    context,
    subject.type === "entity" ? subject.entity : subject.subject,
    film,
  );
}
