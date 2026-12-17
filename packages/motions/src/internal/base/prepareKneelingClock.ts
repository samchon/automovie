import type {
  IAutoMovieMotionHumanKneel,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesScaled,
} from "@automovie/interface";

import { KNEEL_PHASE_SECONDS } from "../floor-support/kneeling/KNEEL_PHASE_SECONDS";
import type { PHASESEntryItem } from "../floor-support/kneeling/kneel-phase-seconds/PHASESEntryItem";
import { WALK_ROOT_REFERENCE_HIP } from "../locomotion/WALK_ROOT_REFERENCE_HIP";
import type { KneelingInstant } from "./KneelingInstant";

/** Lay out a kneel's phases, its hold and the same phases back up. */
export function prepareKneelingClock(
  props: Omit<IAutoMovieMotionHumanKneel.IParams, "balance">,
): IAutoMovieMotionHumanPhases.ISequence<KneelingInstant> {
  const kind: IAutoMovieMotionHumanKneel.Kind = props.kind ?? "one";
  const length = (phase: PHASESEntryItem): IAutoMovieMotionHumanPhasesScaled => ({
    type: "scaled",
    duration: KNEEL_PHASE_SECONDS[phase],
    by: "hipHeight",
    reference: WALK_ROOT_REFERENCE_HIP,
  });
  return {
    phases: [
      { name: "stepBack", length: length("step") },
      { name: "lowering", length: length("lower"), event: false },
      { name: "kneeContact", length: kind === "one" ? 0 : length("second") },
      ...(kind === "one"
        ? []
        : [
            {
              name: "secondKnee" as const,
              length: kind === "both" ? 0 : length("sit"),
            },
          ]),
      { name: "settled", length: props.hold ?? 1.5, still: true },
      ...(props.rise === false
        ? []
        : [
            ...(kind === "sitBack"
              ? [{ name: "seatOff" as const, length: length("sit") }]
              : []),
            ...(kind === "one"
              ? []
              : [{ name: "kneeOff" as const, length: length("second") }]),
            {
              name: kind === "one" ? ("kneeOff" as const) : ("frontUp" as const),
              length: length("lower"),
            },
            { name: "stepForward" as const, length: length("step") },
          ]),
    ],
    manner: props.manner,
  };
}
