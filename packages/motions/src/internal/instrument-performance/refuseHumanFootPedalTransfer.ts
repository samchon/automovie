import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Diagnose an entry, plate or transfer pose the leg cannot use. */
export function refuseHumanFootPedalTransfer(
  reason: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "staging",
    value: "pedal transfer",
    reason,
    fix: "stage a flat foot by a reachable pedal and give the transfer room above the ground",
  });
}
