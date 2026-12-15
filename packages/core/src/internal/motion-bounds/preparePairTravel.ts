import type { IAutoMovieMotionLinearSpeedBound } from "@automovie/interface";

import type { AutoMovieCoreMotionBound } from "../../geometry/intersection/AutoMovieCoreMotionBound";
import {
  addMotionKeyFractions,
  roundMotionKeyFraction,
  sqrtMotionKeyFraction,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { AnalyticCenterPath } from "./AnalyticCenterPath";
import type { FractionVector } from "./FractionVector";
import type { IHermiteCell } from "./IHermiteCell";
import type { IRigidCenterPath } from "./IRigidCenterPath";
import { cellSpeed } from "./cellSpeed";
import { difference } from "./difference";
import { dot } from "./dot";
import { prepareMotionTravel } from "./prepareMotionTravel";

/** Binds the sum of the two material certificates over their common spans. */
export function preparePairTravel(
  a: AnalyticCenterPath | IRigidCenterPath,
  b: AnalyticCenterPath | IRigidCenterPath,
  start: number,
  end: number,
): AutoMovieCoreMotionBound.IPrepared | undefined {
  if (a.type === "affine" && b.type === "affine") {
    const velocity: FractionVector = difference(b.velocity, a.velocity);
    const travel = prepareMotionTravel([
      { start, end, speed: sqrtMotionKeyFraction(dot(velocity, velocity), 1) },
    ]);
    return travel.success ? travel.value : undefined;
  }
  function spans(
    path: AnalyticCenterPath | IRigidCenterPath,
  ): readonly IAutoMovieMotionLinearSpeedBound[] {
    if (path.type === "rigid") return path.bounds;
    if (path.type === "polynomial-translation")
      return path.cells.map(
        (cell: IHermiteCell): IAutoMovieMotionLinearSpeedBound => ({
          start: cell.start,
          end: cell.end,
          speed: cellSpeed(cell),
        }),
      );
    return [
      {
        start,
        end,
        speed: sqrtMotionKeyFraction(dot(path.velocity, path.velocity), 1),
      },
    ];
  }
  const left: readonly IAutoMovieMotionLinearSpeedBound[] = spans(a);
  const right: readonly IAutoMovieMotionLinearSpeedBound[] = spans(b);
  const bounds: IAutoMovieMotionLinearSpeedBound[] = [];
  let i: number = 0;
  let j: number = 0;
  let from: number = start;
  while (from < end) {
    while (left[i]!.end <= from) ++i;
    while (right[j]!.end <= from) ++j;
    const x: IAutoMovieMotionLinearSpeedBound = left[i]!;
    const y: IAutoMovieMotionLinearSpeedBound = right[j]!;
    if (x.speed === Infinity || y.speed === Infinity) return undefined;
    const to: number = Math.min(x.end, y.end, end);
    const speed: number = roundMotionKeyFraction(
      addMotionKeyFractions(
        toMotionKeyFraction(x.speed),
        toMotionKeyFraction(y.speed),
      ),
      1,
    );
    bounds.push({ start: from, end: to, speed });
    from = to;
  }
  const travel = prepareMotionTravel(bounds);
  return travel.success ? travel.value : undefined;
}
