import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

import type { AssistedTransferEvent } from "./AssistedTransferEvent";
import type { AssistedTransferPhase } from "./AssistedTransferPhase";

/**
 * Declare the phases both performers of a helped transfer share.
 *
 * Each phase lasts 0.55 seconds when the author states none, as the transfer's
 * contract says.
 */
export function declareAssistedTransferClock(
  seconds: number = 0.55,
): IAutoMovieMotionHumanPhases.ISequence<
  AssistedTransferPhase,
  AssistedTransferEvent
> {
  return {
    phases: (
      ["settle", "clasp", "stand", "lead", "follow", "sit", "release"] as const
    ).map((name) => ({ name, length: seconds, fixed: true })),
    names: {
      clasp: "sourceSupported",
      stand: "clasped",
      lead: "standingTogether",
      follow: "leadingFoot",
      sit: "destinationFeet",
      release: "destinationSupported",
      end: "released",
    },
  };
}
