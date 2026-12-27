import { AutoMovieGeometryExactPolynomialsOperations as Polynomial } from "@automovie/geometry";
import type {
  IAutoMovieRigJointBall,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { twistBorders } from "../staging-reporting/twistBorders";
import { twistPlane } from "../staging-reporting/twistPlane";
import type { ICubicBounds } from "./ICubicBounds";
import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import { planeFaults } from "./planeFaults";
import { restartCubic } from "./restartCubic";
import { sumCubics } from "./sumCubics";

/**
 * Compare the twist of a ball with the bound that its swing leaves.
 *
 * The time is cut where the swing passes a line at which another plane of the bound can begin
 * to hold. Between two of them the twist less the plane is one cubic, so its test is exact.
 * The two bounds and all stretches of one joint use the same swing lines.
 */
export function twistFaults(
  samples: readonly IAutoMovieRigJointBall.ITwist[],
): (
  stretch: IJointStretch,
  of: keyof IAutoMovieRigRange,
  bounds: ICubicBounds,
) => IFault[] {
  let borders: ReturnType<typeof twistBorders> | undefined;
  return ({ start, seconds, curves: [across, along, twist] }, of, bounds) => {
    borders ??= twistBorders(samples);
    const swings: readonly Float64Array[] = [across!, along!];
    const roots = borders.flatMap(({ weights, value }) =>
      Polynomial.encloseCubicLevel(sumCubics(swings, weights, 0), seconds, value).interior);
    return planeFaults(start, seconds, roots, (from, at) => {
      const local = swings.map((curve) => restartCubic(curve, from));
      const [x, y] = local.map((one) => one.reduceRight((sum, term) => sum * at + term, 0));
      const { base, slopes } = twistPlane(samples, of, x!, y!);
      return sumCubics(
        [...local, restartCubic(twist!, from)],
        [...slopes.map((slope) => -slope), 1],
        -base,
      );
    }, bounds);
  };
}
