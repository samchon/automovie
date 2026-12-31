import type {
  IAutoMovieOpeningProfile,
  IAutoMovieVector2,
} from "@automovie/interface";

import { binary64SumProductsSign } from "../binary64/binary64SumProductsSign";
import {
  type IMotionKeyFraction,
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { outwardArcCorner } from "./outwardArcCorner";

export function outlineHull(
  profile: IAutoMovieOpeningProfile,
): IAutoMovieVector2[] {
  const points: IAutoMovieVector2[] = profile.outline;
  const bulges = profile.bulges;
  if (!bulges?.some((bulge) => bulge !== 0)) return points.slice();
  const winding: number = orientation();
  const hull: IAutoMovieVector2[] = [];
  for (let i: number = 0; i < points.length; ++i) {
    const from: IAutoMovieVector2 = points[i]!;
    hull.push(from);
    const bulge: number = bulges[i] ?? 0;
    if (bulge === 0 || (bulge > 0 && winding > 0) || (bulge < 0 && winding < 0)) continue;
    const to: IAutoMovieVector2 = points[(i + 1) % points.length]!;
    // The chord length cancels between the unit normal and the sagitta.
    const ax: IMotionKeyFraction = toMotionKeyFraction(from.x);
    const ay: IMotionKeyFraction = toMotionKeyFraction(from.y);
    const bx: IMotionKeyFraction = toMotionKeyFraction(to.x);
    const by: IMotionKeyFraction = toMotionKeyFraction(to.y);
    const dx: IMotionKeyFraction = subtractMotionKeyFractions(bx, ax);
    const dy: IMotionKeyFraction = subtractMotionKeyFractions(by, ay);
    if (!dx.numerator && !dy.numerator) continue;
    const half: IMotionKeyFraction = scaleMotionKeyFraction(toMotionKeyFraction(bulge), 1n, 2n);
    const nx: IMotionKeyFraction = multiplyMotionKeyFractions(scaleMotionKeyFraction(dy, -1n), half);
    const ny: IMotionKeyFraction = multiplyMotionKeyFractions(dx, half);
    hull.push(
      outwardArcCorner(addMotionKeyFractions(ax, nx), addMotionKeyFractions(ay, ny), nx, ny, scaleMotionKeyFraction(dx, -1n), scaleMotionKeyFraction(dy, -1n)),
      outwardArcCorner(addMotionKeyFractions(bx, nx), addMotionKeyFractions(by, ny), nx, ny, dx, dy),
    );
  }
  return hull;

  function orientation(): number {
    if (points.length < 3) return 0;
    const terms: number[][] = [];
    let previous: IAutoMovieVector2 = points[points.length - 1]!;
    for (const next of points) {
      terms.push([previous.x, next.y], [-previous.y, next.x]);
      previous = next;
    }
    return binary64SumProductsSign(terms)!;
  }
}
