import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { prepareActionSummary } from "./prepareActionSummary";

/** Keep a refused plan's playable base without a completion cue or cuts. */
export function prepareSportPhase(
  context: IAutoMovieMotionHumanActionContext,
  base: IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError>,
  end: number,
  family: string,
  decisive?: string,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const name: "crossing" | "act" = family === "parkourVault"
    ? "crossing"
    : "act";
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<typeof name>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [{ name, length: end, fixed: true, event: false }],
    });
  if (!clock.success)
    return prepareActionSummary(context, {
      family,
      summaries: [{ end, events: (): IAutoMovieMotionEvent[] => [] }],
      parts: [base],
      tails: [[clock]],
    });
  const cuts: readonly string[] = base.success && name === "act"
    ? ["stand", "walk", family]
    : [];
  const warnings: IAutoMovieMotionError[] = [
    ...(base.warnings ?? []),
    ...(clock.warnings ?? []),
  ];
  return prepareActionSummary(context, {
    family,
    summaries: [{ ...clock.value, events: (): IAutoMovieMotionEvent[] => [] }],
    parts: [warnings.length === 0 ? base : { ...base, warnings }],
    tails: [[]],
    ...(base.success && decisive !== undefined ? { decisive } : {}),
    ...(cuts.length === 0 ? {} : {
      interrupts: Object.fromEntries(
        cuts.map(
          (cut: string): [string, IAutoMovieMotionHumanInterruptRow[]] => [
            cut,
            [{
              window: { start: "relax", end: 1 },
              kind: "inertialize",
              entry: 0,
              blend: AutoMovieMotionHumanCut.blend("deliberate"),
            }],
          ],
        ),
      ),
    }),
  });
}
