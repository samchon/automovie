import {
  AutoMovieEngineMath,
  AutoMovieEngineSwingTwistBasis,
  AutoMovieEngineSwivelJointReadings,
} from "@automovie/engine";

import { HUMAN_BEND_ENCLOSURE_FLOOR } from "../bend-enclosure/HUMAN_BEND_ENCLOSURE_FLOOR";
import { HUMAN_BEND_ENCLOSURE_SLACK } from "../bend-enclosure/HUMAN_BEND_ENCLOSURE_SLACK";
import { prepareHumanBendEnclosureAt } from "../bend-enclosure/prepareHumanBendEnclosureAt";

/**
 * Whether an axis's fitted reading gives the decomposition's angle at a swivel.
 */
export function agrees(
  read: AutoMovieEngineSwivelJointReadings.IRead,
  swivel: number,
  actual: number,
): boolean {
  let fitted: number;
  if (read.type === "middle") {
    const s: number = prepareHumanBendEnclosureAt(read.sine)(swivel);
    if (Math.abs(s) > 1 - HUMAN_BEND_ENCLOSURE_FLOOR) return false;
    fitted = Math.asin(s) * AutoMovieEngineSwingTwistBasis.DEG;
  } else {
    const x: number = prepareHumanBendEnclosureAt(read.x)(swivel);
    const y: number = prepareHumanBendEnclosureAt(read.y)(swivel);
    if (Math.hypot(x, y) < HUMAN_BEND_ENCLOSURE_FLOOR) return false;
    fitted = read.turn * Math.atan2(y, x) * AutoMovieEngineSwingTwistBasis.DEG;
  }
  const gap: number = Math.abs(
    AutoMovieEngineMath.wrapDegrees(fitted - actual),
  );
  return gap <= HUMAN_BEND_ENCLOSURE_SLACK / 100;
}
