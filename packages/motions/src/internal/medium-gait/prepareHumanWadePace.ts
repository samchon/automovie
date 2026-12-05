import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";

import { prepareSum } from "../aquatic-motion/human-water/prepareSum";
import { WADE_DEPTH } from "./human-medium-walk-data/WADE_DEPTH";
import { WADE_SHARE } from "./human-medium-walk-data/WADE_SHARE";

/**
 * Prepare the walking pace in water, as a share of the land pace.
 *
 * Drag grows with the square of the speed, so at a held propulsive force the
 * speed goes as the inverse square root of the drag a unit forward speed meets.
 * The law is calibrated on the wading measurement, `WADE_SHARE` of the land
 * speed at `WADE_DEPTH` (Fantozzi et al. 2015). The calibration drag is read
 * once here.
 *
 * @param body The wading body.
 * @param bones Its resolved entry pose.
 * @param ground The floor's height under it, metres.
 * @returns The pace share, 1 or less, of the forward drag a unit forward speed
 *   meets at the walked depth, newtons; 1 for no drag.
 */
export function prepareHumanWadePace(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  ground: number,
): (drag: number) => number {
  const calibration: number = AutoMovieEngineVector3.length(
    prepareSum(body, { surface: ground + WADE_DEPTH })(bones, FORWARD).drag,
  );
  return (drag: number): number => (drag === 0 ? 1 : Math.min(1, WADE_SHARE * Math.sqrt(calibration / drag)));
}

const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
