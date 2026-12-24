import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import type {
  IAutoMovieAngleRange,
  IAutoMovieJointCoupling,
} from "@automovie/interface";

import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import { prepareApplyCoupling } from "./prepareApplyCoupling";

const DEG2RAD = AutoMovieGeometryQuaternion.DEG2RAD;

/**
 * Prepare the values a follower takes while its leader stays in a range.
 *
 * Every coupling is monotone between its own turning points: a table's inner
 * points and a crank's two dead centres. Its extremes over a range lie at the
 * ends or at a turning point inside, as Boost's interval `cos` splits a range
 * into monotone parts (`boost/numeric/interval/transc.hpp` of Boost 1.91.0,
 * BSL-1.0, Copyright 2000 Jens Maurer, 2002 Hervé Brönnimann, Guillaume
 * Melquiond and Sylvain Pion).
 *
 * @param coupling An admitted coupling.
 * @returns The reader of the follower's range. Either end of the leader's range
 *   may be infinite.
 */
export function prepareCouplingRange(
  coupling: IAutoMovieJointCoupling,
): (leader: IAutoMovieAngleRange) => IAutoMovieAngleRange {
  const apply: (leader: number) => number = prepareApplyCoupling(coupling);
  if (coupling.type === "ratio")
    return coupling.ratio === 0
      ? (): IAutoMovieAngleRange => hull([apply(0)])
      : ({ min, max }: IAutoMovieAngleRange): IAutoMovieAngleRange =>
          hull([apply(min), apply(max)]);
  if (coupling.type === "table")
    return ({ min, max }: IAutoMovieAngleRange): IAutoMovieAngleRange =>
      hull([
        apply(min),
        apply(max),
        ...coupling.points
          .filter(({ leader }): boolean => leader > min && leader < max)
          .map(({ follower }): number => follower),
      ]);
  const { crank, rod, offset = 0, dead = 0 }: typeof coupling = coupling;
  // Crank and rod are collinear at both: outstretched, and folded half a turn on.
  const centres: readonly number[] = [
    dead,
    dead +
      (Math.PI + asinBinary64(offset / (rod - crank)) - asinBinary64(offset / (rod + crank))) /
        DEG2RAD,
  ];
  const stroke: IAutoMovieAngleRange = hull(centres.map(apply));
  return ({ min, max }: IAutoMovieAngleRange): IAutoMovieAngleRange =>
    max - min >= 360
      ? stroke
      : hull([
          apply(min),
          apply(max),
          ...centres
            .filter(
              (centre: number): boolean =>
                centre + Math.ceil((min - centre) / 360) * 360 <= max,
            )
            .map(apply),
        ]);
}

function hull(values: readonly number[]): IAutoMovieAngleRange {
  return { min: Math.min(...values), max: Math.max(...values) };
}
