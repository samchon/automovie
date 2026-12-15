import type { IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieCoreMotionRotorcraft } from "../../motion/evaluation/AutoMovieCoreMotionRotorcraft";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";
import { refuseKernel } from "../motion-validation/refuseKernel";
import { prepareRotorcraftAutorotation } from "../rotorcraft-motion/prepareRotorcraftAutorotation";

/**
 * Prepares a rotorcraft descent from authored body and blade keys.
 */
export function rotorcraftAutorotate(
  props: AutoMovieCoreMotionRotorcraft.IAutorotation,
):
  | IAutoMovieResult.ISuccess<AutoMovieCoreMotionRotorcraft.IPlan, never>
  | IKernelRefusal<AutoMovieCoreMotionRotorcraft.RefusalKind> {
  if (props.position.y - props.ground <= Math.max(0, props.flare))
    return refuseKernel(
      "height",
      "position.y",
      props.position.y,
      "Place the entry above the shot's ground and flare marker.",
    );
  return prepareRotorcraftAutorotation(props);
}
