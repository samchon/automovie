import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareHumanCurve } from "../../prepared-tracks/prepareHumanCurve";

/**
 * Lower one generated stop at action second zero. With no adjacent span
 * the key is the constant coefficient, including its sign at zero. Capture
 * live lanes in caller order and preserve native diagnostics on refusal.
 */
export function compileHumanVectorHold(
  x: number,
  y: number,
  z: number,
): IAutoMovieMotionHumanPreparedCurve {
  if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z))
    return { times: [0], width: 3, degree: 0, coefficients: [x, y, z] };
  return prepareHumanCurve({
    type: "vector",
    keys: [{ type: "stop", time: 0, value: { x, y, z } }],
  });
}
