import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { prepareFootholdAtPoint } from "../motion-stance/prepareFootholdAtPoint";
import { refuseKernel } from "../motion-validation/refuseKernel";

import type { AutoMovieEngineMotionFoothold } from "../../motion/AutoMovieEngineMotionFoothold";

/**
 * Admit the requested point as the sole's origin.
 */
export function footholdFind(
  props: AutoMovieEngineMotionFoothold.IProps,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionFoothold.IFoothold>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionFoothold.RefusalKind> {
  const { radius, near }: AutoMovieEngineMotionFoothold.IProps = props;
  const prepared: ReturnType<typeof prepareFootholdAtPoint> =
    prepareFootholdAtPoint(props);
  if (!prepared.success) return prepared;
  if (radius < 0)
    return refuseKernel(
      "radius",
      "radius",
      radius,
      "use a nonnegative radius",
      { minimum: 0, unit: "m" },
    );
  const result: ReturnType<typeof prepared.value> =
    prepared.value(near.x, near.z);
  if (result.success || radius === 0) return result;
  return refuseKernel(
    "search",
    "radius",
    radius,
    `the requested point failed ${result.type}; give another point explicitly`,
  );
}
