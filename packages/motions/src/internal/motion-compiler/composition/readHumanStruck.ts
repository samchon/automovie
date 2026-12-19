import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionTarget,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanStruck } from "./IHumanStruck";

/**
 * Read the region of the performer that another placed action strikes.
 *
 * @param context The performer and the placed actions.
 * @param against The anchor of the other action.
 * @param path The anchor's address, for the findings.
 * @returns The struck region with the other action, or the finding that it
 *   strikes nothing of the performer.
 */
export function readHumanStruck(
  context: Pick<IAutoMovieMotionHumanActionContext, "action" | "subject" | "offset">,
  against: string,
  path: string,
): IAutoMovieResult<IHumanStruck, IAutoMovieMotionError, null> {
  const placed: ReturnType<typeof context.action> = context.action(against);
  if (!placed.success) return placed;
  const { at }: { at?: IAutoMovieMotionTarget } = placed.value.params;
  if (at?.kind !== "person" || at.subject !== context.subject)
    return refuseHumanMotion({
      kind: "parameter",
      axis: path,
      value: against,
      reason: "the other action strikes nothing of this performer",
      fix: "name the anchor of an action whose target is this performer",
    }, context.offset);
  return { success: true, value: { region: at.region, placed: placed.value } };
}
