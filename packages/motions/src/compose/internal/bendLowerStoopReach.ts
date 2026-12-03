import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { BEND_LOWER_KNEE } from "./BEND_LOWER_KNEE";

/*
 * The squared hip-to-ankle distance of the deepest stoop, square metres.
 */
export function bendLowerStoopReach(body: IAutoMovieMotionHumanBody): number {
  const { thigh, shank }: IAutoMovieMotionHumanBody["measure"] = body.measure;
  return (
    thigh * thigh +
    shank * shank +
    2 * thigh * shank * Math.cos((BEND_LOWER_KNEE.stoop * Math.PI) / 180)
  );
}
