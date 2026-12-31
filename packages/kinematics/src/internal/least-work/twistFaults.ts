import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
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
    const x0: number = across![0]!;
    const y0: number = along![0]!;
    const xHull = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(
      Float64Array.of(0, across![1]!, across![2]!, across![3]!),
      0,
      seconds,
    );
    const yHull = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(
      Float64Array.of(0, along![1]!, along![2]!, along![3]!),
      0,
      seconds,
    );
    const roots: AutoMovieGeometryExactPolynomialsOperations.IGridRoot[] = [];
    for (const { weights, value } of borders) {
      const wx: number = weights[0]!;
      const wy: number = weights[1]!;
      const loSum: number =
        (wx >= 0 ? wx * xHull.min : wx * xHull.max) +
        (wy >= 0 ? wy * yHull.min : wy * yHull.max);
      const hiSum: number =
        (wx >= 0 ? wx * xHull.max : wx * xHull.min) +
        (wy >= 0 ? wy * yHull.max : wy * yHull.min);
      const diff: number = value - (wx * x0 + wy * y0);
      if (
        diff < AutoMovieGeometryMath.adjacentFloat64(loSum, false) ||
        diff > AutoMovieGeometryMath.adjacentFloat64(hiSum, true)
      )
        continue;
      const combined = sumCubics(swings, weights, 0);
      const cHull = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(
        Float64Array.of(0, combined[1]!, combined[2]!, combined[3]!),
        0,
        seconds,
      );
      const cDiff: number = value - combined[0]!;
      if (cDiff < cHull.min || cDiff > cHull.max) continue;
      roots.push(...AutoMovieGeometryExactPolynomialsOperations.encloseCubicLevel(combined, seconds, value).interior);
    }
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
