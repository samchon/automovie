import type { IAutoMovieMotionHumanPerformerReader } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";

/**
 * The named partner, or a refusal.
 */
export function partnerOf(
  context: AquaticPostureContext,
): IAutoMovieMotionHumanPerformerReader {
  const partner: string | undefined = context.params.partner;
  if (partner === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partner",
      value: null,
      reason: "a rescue joins a rescuer and a victim",
      fix: "name the other performer in partner",
    });
  return context.performer(partner);
}
