import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
import type { IAutoMovieSwivelNear } from "@automovie/interface";

import type { Between } from "./Between";

export function prepareTurned(
  from: IAutoMovieSwivelNear | undefined,
  to: IAutoMovieSwivelNear | undefined,
): Between {
  if (from === undefined || to === undefined || from.branch !== to.branch)
    return undefined;
  const { branch, swivel } = from;
  const turn: number = to.swivel - swivel;
  const delta: number = turn - 360 * Math.round(turn / 360);
  return (w: number): IAutoMovieSwivelNear => ({
    branch,
    swivel: swivel + w * delta,
    tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
  });
}
