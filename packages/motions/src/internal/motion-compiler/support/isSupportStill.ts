import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { isHumanMissing } from "../../human-performance-reading/isHumanMissing";
import { readHumanPropBinding } from "../../human-performance-reading/readHumanPropBinding";
import type { SupportTarget } from "./SupportTarget";

/**
 * Whether a bearing frame stands still for the whole action.
 *
 * The performer's own body is read as the action is entered, so a frame stated
 * from it never moves. A prop stands still when it is fixed and neither it nor
 * a part of it is driven. Another performer, a meeting and a held or worn prop
 * move.
 */
export function isSupportStill(
  context: IAutoMovieMotionHumanActionContext,
  target: SupportTarget,
): boolean {
  return still(target);

  function still(node: object): boolean {
    if (
      "type" in node &&
      (node.type === "meeting" || node.type === "held" || node.type === "worn")
    )
      return false;
    for (const [key, value] of Object.entries(node)) {
      if (key === "entity" || key === "subject") {
        if (typeof value === "string" && !fixed(value)) return false;
      } else if (typeof value === "object" && value !== null && !still(value))
        return false;
    }
    return true;
  }

  function fixed(subject: string): boolean {
    if (subject === context.subject) return true;
    const bound: ReturnType<typeof readHumanPropBinding> | undefined =
      isPerformer(subject)
        ? undefined
        : readHumanPropBinding(context, subject);
    if (bound?.success !== true) return false;
    const prop: IAutoMovieMotionHumanProp = bound.value.prop;
    return (
      prop.fixed === true &&
      prop.motion === undefined &&
      prop.hasArticulations !== true &&
      prop.articulate === undefined &&
      prop.articulateSite === undefined &&
      prop.poseAt === undefined &&
      prop.point === undefined
    );
  }

  function isPerformer(subject: string): boolean {
    try {
      context.performer(subject);
      return true;
    } catch (error: unknown) {
      if (!isHumanMissing(error, "performer", subject)) throw error;
      return false;
    }
  }
}
