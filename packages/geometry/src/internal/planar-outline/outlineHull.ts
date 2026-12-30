import type {
  IAutoMovieOpeningProfile,
  IAutoMovieVector2,
} from "@automovie/interface";

import { binary64SumProductsSign } from "../binary64/binary64SumProductsSign";
import {
  type IMotionKeyFraction,
  addMotionKeyFractions as add,
  multiplyMotionKeyFractions as multiply,
  scaleMotionKeyFraction as scale,
  subtractMotionKeyFractions as subtract,
  toMotionKeyFraction as exact,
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
    const ax: IMotionKeyFraction = exact(from.x);
    const ay: IMotionKeyFraction = exact(from.y);
    const bx: IMotionKeyFraction = exact(to.x);
    const by: IMotionKeyFraction = exact(to.y);
    const dx: IMotionKeyFraction = subtract(bx, ax);
    const dy: IMotionKeyFraction = subtract(by, ay);
    if (!dx.numerator && !dy.numerator) continue;
    const half: IMotionKeyFraction = scale(exact(bulge), 1n, 2n);
    const nx: IMotionKeyFraction = multiply(scale(dy, -1n), half);
    const ny: IMotionKeyFraction = multiply(dx, half);
    hull.push(
      outwardArcCorner(add(ax, nx), add(ay, ny), nx, ny, scale(dx, -1n), scale(dy, -1n)),
      outwardArcCorner(add(bx, nx), add(by, ny), nx, ny, dx, dy),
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
