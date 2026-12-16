import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanTypeText,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { prepareHumanBaseOnly } from "../part-composition/prepareHumanBaseOnly";

/**
 * Type the text with both index fingers from the entry posture.
 */
export function everydayTypeText(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTypeText.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const prepared: ReturnType<typeof AutoMovieMotionHumanHand.prepareTyping> =
    AutoMovieMotionHumanHand.prepareTyping(context, context.params);
  if (!prepared.success) return prepared;
  const typing: IAutoMovieMotionHumanHand.IPreparedTyping = prepared.value;
  const timed: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"typing">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "typing", length: typing.end, fixed: true, event: false },
      ],
    });
  const warnings: IAutoMovieMotionError[] = [
    ...(prepared.warnings ?? []),
    ...(timed.warnings ?? []),
  ];
  if (!timed.success) return warnings.length === 0 ? timed : { ...timed, warnings };
  const phases: IAutoMovieMotionHumanPhases<"start" | "typing" | "end"> = timed.value;
  const composed: ReturnType<typeof prepareHumanBaseOnly> = prepareHumanBaseOnly<"typing">(context, {
    clocks: [{ ...phases, events: () => [] }],
    parts: [typing.part],
  });
  warnings.push(...(composed.warnings ?? []));
  return warnings.length === 0 ? composed : { ...composed, warnings };
}
