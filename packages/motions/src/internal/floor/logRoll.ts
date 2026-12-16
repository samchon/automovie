import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLogRoll,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import { prepareHumanBaseSummary } from "../part-composition/prepareHumanBaseSummary";
import { prepareHumanBaseWithPart } from "../part-composition/prepareHumanBaseWithPart";

/** Roll a lying performer toward the chosen side and cut after settling. */
export function logRoll(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLogRoll>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const roll: ReturnType<typeof AutoMovieMotionHumanBase.prepareLogRoll> = AutoMovieMotionHumanBase.prepareLogRoll(
    context,
    context.params,
  );
  if (roll.value === null) return noHumanMotionValue(roll);
  if (!roll.success)
    return prepareHumanBaseSummary(context, {
      summaries: [{ end: roll.value.phases.end, events: () => [] }],
      parts: [{ ...roll, value: roll.value.base }],
    });
  const { phases, base, part }: IAutoMovieMotionHumanLogRoll.IPrepared = roll.value;
  return prepareHumanBaseWithPart(context, {
    clocks: [phases],
    parts: [{ ...roll, value: base }, part],
    decisive: "rolled",
    interrupts: {
      any: [
        { window: { start: "settled", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
  });
}
