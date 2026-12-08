import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSupportTransfer,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanStep,
} from "../../authoring/index";
import { DOCK_CUTS } from "./DOCK_CUTS";

/**
 * Take two short steps between named, level carrier surfaces.
 */
export function carrierSupportTransfer(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupportTransfer>,
): IAutoMovieMotionHumanPrepared {
  const { phases, base } = AutoMovieMotionHumanStep.dock(context, {
    ...context.params,
    cues: {
      leadToeOff: "leadToeOff",
      leadContact: "leadContact",
      trailToeOff: "trailToeOff",
      trailContact: "trailContact",
    },
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [],
    decisive: "trailContact",
    family: "supportTransfer",
    interrupts: DOCK_CUTS,
  });
}
