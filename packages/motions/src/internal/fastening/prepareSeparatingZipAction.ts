import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanDressing } from "../../templates/everyday/dressing/AutoMovieMotionHumanDressing";
import { SEPARATING_ZIP_CLOSE } from "./SEPARATING_ZIP_CLOSE";
import { SEPARATING_ZIP_OPEN } from "./SEPARATING_ZIP_OPEN";
import type { SeparatingZipPhase } from "./SeparatingZipPhase";

/** Time the two strokes and keep the named decisive cue at the requested stop. */
export function prepareSeparatingZipAction(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanDressing.ISeparatingZip>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { approach, firstStroke, secondStroke, settle, ...zip }: AutoMovieMotionHumanDressing.ISeparatingZip =
    context.params;
  const timed: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<SeparatingZipPhase, "relax">> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: "first", length: firstStroke, fixed: true, event: false },
        { name: "transfer", length: secondStroke, fixed: true, event: false },
        { name: "finish", length: settle, fixed: true, event: false },
      ],
      names: { end: "relax" },
    },
  );
  if (!timed.success) return timed;
  const phases: IAutoMovieMotionHumanPhases<SeparatingZipPhase | "start" | "end" | "relax"> = timed.value;
  return (zip.direction === "close" ? SEPARATING_ZIP_CLOSE : SEPARATING_ZIP_OPEN)(
    context,
    {
      clocks: [phases],
      operands: [
        {
          type: "handSeparatingZip",
          props: {
            ...zip,
            start: "start",
            first: "first",
            transfer: "transfer",
            finish: "finish",
          },
        },
      ],
    },
  );
}
