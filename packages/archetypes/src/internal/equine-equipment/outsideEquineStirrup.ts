import type { IQuadrupedBarrelSection } from "../quadruped-anatomy/IQuadrupedBarrelSection";
import type { IQuadrupedBarrelWrap } from "../quadruped-anatomy/IQuadrupedBarrelWrap";
import { cornerQuadrupedBarrel } from "../quadruped-anatomy/cornerQuadrupedBarrel";
import { grownQuadrupedBarrel } from "../quadruped-anatomy/grownQuadrupedBarrel";
import { tangentQuadrupedBarrel } from "../quadruped-anatomy/tangentQuadrupedBarrel";
import { wrapQuadrupedBarrel } from "../quadruped-anatomy/wrapQuadrupedBarrel";
import type { IEquineStirrupOutsideProps } from "./IEquineStirrupOutsideProps";
import type { IEquineStirrupSection } from "./IEquineStirrupSection";

import { EQUINE_STIRRUP_LEATHER_RADIUS } from "./EQUINE_STIRRUP_LEATHER_RADIUS";

/**
 * An exterior strap route from the saddle bar to the lower eye rail, its
 * centreline on the barrel oval's parallel curve one leather radius out.
 *
 * Scaling each axis by its semi-axis maps an ellipse to the unit circle and
 * keeps tangency, so the circle's tangents from each end give the parametric
 * guesses that `tangentQuadrupedBarrel` refines onto the parallel curve, which
 * is no ellipse. The route wraps clockwise from the saddle down the flank: a
 * start tangent at or before the end's leaves the one straight run. Otherwise
 * the corners are where tangents of the parallel curve meet, so every run
 * touches it and none comes nearer the barrel.
 * @param props The route's ends and the barrel section.
 * @returns The route's points, from the start to the end.
 */
export function outsideEquineStirrup(
  props: IEquineStirrupOutsideProps,
): readonly IEquineStirrupSection[] {
  const { start, end, section }: IEquineStirrupOutsideProps = props;
  const grown: IQuadrupedBarrelSection = grownQuadrupedBarrel(
    section,
    EQUINE_STIRRUP_LEATHER_RADIUS,
  );
  function guess(point: IEquineStirrupSection, side: number): number {
    const x: number = point.x / grown.halfWidth;
    const y: number = point.y / grown.halfDepth;
    return Math.atan2(y, x) + side * Math.acos(1 / Math.hypot(x, y));
  }
  function touch(point: IEquineStirrupSection, side: number): number {
    return tangentQuadrupedBarrel(
      section,
      { across: point.x, along: point.y },
      EQUINE_STIRRUP_LEATHER_RADIUS,
      guess(point, side),
    );
  }
  const first: number = touch(start, -1);
  const last: number = touch(end, 1);
  // A zero angular interval leaves the one common tangent between the ends.
  if (first <= last) return [start, end];
  // Each corner overhangs the parallel curve by at most the leather radius: its normal turns at most `ratio` times as fast as the parametric angle, about the largest radius of curvature `rho`.
  const a: number = section.halfWidth;
  const b: number = section.halfDepth;
  const ratio: number = Math.max(a / b, b / a);
  const rho: number =
    Math.max((a * a) / b, (b * b) / a) + EQUINE_STIRRUP_LEATHER_RADIUS;
  const segments: number = Math.ceil(
    ((first - last) * ratio) /
      (2 * Math.acos(rho / (rho + EQUINE_STIRRUP_LEATHER_RADIUS))),
  );
  const step: number = (last - first) / segments;
  function at(point: IQuadrupedBarrelWrap): IEquineStirrupSection {
    return { x: point.across, y: point.along };
  }
  const points: IEquineStirrupSection[] = [
    start,
    at(wrapQuadrupedBarrel(section, first, EQUINE_STIRRUP_LEATHER_RADIUS)),
  ];
  for (let index: number = 0; index < segments; ++index)
    points.push(
      at(
        cornerQuadrupedBarrel(
          section,
          first + index * step,
          first + (index + 1) * step,
          EQUINE_STIRRUP_LEATHER_RADIUS,
        ),
      ),
    );
  points.push(
    at(wrapQuadrupedBarrel(section, last, EQUINE_STIRRUP_LEATHER_RADIUS)),
    end,
  );
  return points;
}
