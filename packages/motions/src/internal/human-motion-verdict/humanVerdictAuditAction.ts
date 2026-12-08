import type { IAutoMovieMotionHumanVerdicts } from "@automovie/interface";

import type { IHumanVerdictAuditAction } from "./IHumanVerdictAuditAction";

/**
 * Adapt the prepared motion's declarations once, keeping windows on the
 * action clock for clipping, simulation overrides and balance.
 */
export function humanVerdictAuditAction({
  name,
  offset,
  entryTime,
  end,
  motion,
}: IAutoMovieMotionHumanVerdicts.ISegment): IHumanVerdictAuditAction {
  return {
    name,
    offset,
    entryTime,
    end,
    plan: {
      end: motion.end,
      events: motion.events,
      contacts: motion.contacts,
      ...(motion.decisive === undefined ? {} : { contact: motion.decisive }),
      ...(motion.physical === undefined ? {} : { physical: motion.physical }),
      ...(motion.physicalWindow === undefined
        ? {}
        : { physicalWindow: motion.physicalWindow }),
      ...(motion.balanceWindow === undefined
        ? {}
        : { balanceWindow: motion.balanceWindow }),
    },
  };
}
