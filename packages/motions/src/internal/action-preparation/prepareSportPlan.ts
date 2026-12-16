import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import { placeHumanActionResult } from "./placeHumanActionResult";
import { prepareHumanPlan } from "./prepareHumanPlan";
import { prepareSportAct } from "./prepareSportAct";

/** Lower the admitted sport plan and preserve earlier findings if placement fails. */
export function prepareSportPlan(
  context: IAutoMovieMotionHumanActionContext,
  plan: IAutoMovieMotionHumanActionPlan,
  family: string,
  source: IAutoMovieResult<unknown, IAutoMovieMotionError>,
): ReturnType<typeof prepareSportAct> {
  const read: ReturnType<typeof placeHumanActionResult> =
    placeHumanActionResult({ ...source, value: plan }, context);
  if (read.value === null) return noHumanMotionValue(read);
  const motion: typeof read.value = read.value;
  const row: IAutoMovieMotionHumanInterruptRow = {
    window: { start: "relax", end: 1 },
    kind: "inertialize",
    entry: 0,
    blend: AutoMovieMotionHumanCut.blend("deliberate"),
  };
  return prepareSportAct(
    context,
    { ...read, value: prepareHumanPlan(motion) },
    motion.end,
    {
      family,
      decisive: motion.decisive,
      interrupts: { stand: [row], walk: [row], [family]: [row] },
    },
  );
}
