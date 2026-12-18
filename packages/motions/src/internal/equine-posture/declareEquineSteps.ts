import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieMotionEquine,
  IAutoMovieMotionMovementLeggedPose,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { EQUINE_LIMB_LINKS } from "./EQUINE_LIMB_LINKS";

/** Request an authored 0.08 m hoof lift above each landing. */
export function declareEquineSteps(
  props: IAutoMovieMotionEquine.IPhases,
  pattern: Pick<Extract<IAutoMovieMotionEquine.PoseProgram, { type: "steps" }>, "sequence" | "count" | "stride">,
): IAutoMovieMotionMovementLeggedPose {
  return AutoMovieMotionCompiler.leggedPose(props, {
    type: "steps",
    limbs: Object.keys(EQUINE_LIMB_LINKS) as AutoMovieQuadrupedLimb[],
    lift: 0.08,
    ...pattern,
  });
}
