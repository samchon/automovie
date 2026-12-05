import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { prepareRotorcraftAutorotation } from "../rotorcraft-motion/prepareRotorcraftAutorotation";
import { refuseKernel } from "../motion-validation/refuseKernel";

import type { AutoMovieEngineMotionRotorcraft } from "../../motion/AutoMovieEngineMotionRotorcraft";

/**
 * Prepares a rotorcraft descent from authored body and blade keys.
 */
export function rotorcraftAutorotate(
  props: AutoMovieEngineMotionRotorcraft.IAutorotation,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionRotorcraft.IPlan>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionRotorcraft.RefusalKind> {
  if (!(props.position.y - props.ground > Math.max(0, props.flare)))
    return refuseKernel(
      "height",
      "position.y",
      props.position.y,
      "Place the entry above the shot's ground and flare marker.",
    );
  return prepareRotorcraftAutorotation(props);
}
