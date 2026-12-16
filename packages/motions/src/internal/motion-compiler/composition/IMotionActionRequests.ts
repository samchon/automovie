import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSelectiveSetDown,
  IAutoMovieMotionHumanSurface,
} from "@automovie/interface";

import type { requestPickUp } from "./requestPickUp";
import type { custodyPreparePutDown } from "../../custody/custodyPreparePutDown";
import type { custodyPreparePutDownAperture } from "../../custody/custodyPreparePutDownAperture";
import type { prepareHumanTouchAction } from "../../touch-contact/prepareHumanTouchAction";
import type { prepareHumanKissAction } from "../../kiss/prepareHumanKissAction";
import type { humanCarriedActBearing } from "../../assisted-transitions/humanCarriedActBearing";
import type { humanCarriedActBorne } from "../../assisted-transitions/humanCarriedActBorne";

import type { ActionOptions } from "./ActionOptions";

/** Correlated source contexts and live parameters for actions which resolve their own layers. */
export interface IMotionActionRequests {
  selectivePlacement: [
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelectiveSetDown.IStage>,
    ActionOptions<"interrupts">,
  ];
  snowGlide: [
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ISnowGlideParams>,
    ActionOptions<"interrupts" | "yields">,
  ];
  pickUp: [Parameters<typeof requestPickUp>[0], ActionOptions<"interrupts">];
  putDown: [Parameters<typeof custodyPreparePutDown>[0], ActionOptions<"interrupts">];
  putDownAperture: [Parameters<typeof custodyPreparePutDownAperture>[0], ActionOptions<"interrupts">];
  touch: [Parameters<typeof prepareHumanTouchAction>[0], ActionOptions & { repetition?: number | undefined }];
  kiss: [Parameters<typeof prepareHumanKissAction>[0], ActionOptions];
  bearing: [Parameters<typeof humanCarriedActBearing>[0], ActionOptions<"interrupts"> & { carries: Parameters<typeof humanCarriedActBearing>[1]; take: number }];
  borne: [Parameters<typeof humanCarriedActBorne>[0], ActionOptions<"interrupts" | "yields"> & { carries: Parameters<typeof humanCarriedActBorne>[1]; take: number }];
}
