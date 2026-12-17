import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSupportTransfer,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { DOCK_CUTS } from "./DOCK_CUTS";
import { prepareDockTransfer } from "./prepareDockTransfer";

/**
 * Take two short steps between named, level carrier surfaces.
 */
export function carrierSupportTransfer(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupportTransfer>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  return prepareDockTransfer(
    context,
    {
      ...context.params,
      cues: {
        leadToeOff: "leadToeOff",
        leadContact: "leadContact",
        trailToeOff: "trailToeOff",
        trailContact: "trailContact",
      },
    },
    { interrupts: DOCK_CUTS },
  );
}
