import type {
  IAutoMovieRigJointBall,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { clamp } from "../scalar-arithmetic/scalarArithmetic/clamp";
import type { ITwistRoom } from "./ITwistRoom";

/**
 * The range of a twist at one swing, linear between the measured swings around it.
 *
 * Of all ways to write a swing as a mean of three samples, the one with the least mean
 * square of the samples is that of their triangulation by empty circles (Delaunay), because
 * the squares lie on a paraboloid whose lower hull is that triangulation. A swing outside of
 * all samples takes the range at the nearest place between them. So the range has no jump.
 * On an edge of the triangulation the slopes are those of the triangle that is listed first.
 */
export function twistRoom(
  samples: readonly IAutoMovieRigJointBall.ITwist[],
  swingX: number,
  swingY: number,
): ITwistRoom {
  const x: number = clamp(swingX, -FAR, FAR);
  const y: number = clamp(swingY, -FAR, FAR);
  const count: number = samples.length;

  let found: boolean = false;
  let bestSpread: number = Infinity;
  let s0: number = 0;
  let s1: number = 0;
  let s2: number = 0;
  let p0: number = 0;
  let p1: number = 0;
  let p2: number = 0;
  let bx0: number = 0;
  let bx1: number = 0;
  let bx2: number = 0;
  let by0: number = 0;
  let by1: number = 0;
  let by2: number = 0;

  // Search for the best enclosing triangle without per-triple heap allocations.
  for (let a: number = 0; a < count; ++a) {
    const sa: IAutoMovieRigJointBall.ITwist = samples[a]!;
    const ax: number = sa.x;
    const ay: number = sa.y;
    const px: number = x - ax;
    const py: number = y - ay;
    const sqA: number = ax * ax + ay * ay;
    for (let b: number = a + 1; b < count; ++b) {
      const sb: IAutoMovieRigJointBall.ITwist = samples[b]!;
      const sbx: number = sb.x;
      const sby: number = sb.y;
      const bx: number = sbx - ax;
      const by: number = sby - ay;
      const sqB: number = sbx * sbx + sby * sby;
      const bxPyMinusByPx: number = bx * py - by * px;
      for (let c: number = b + 1; c < count; ++c) {
        const sc: IAutoMovieRigJointBall.ITwist = samples[c]!;
        const scx: number = sc.x;
        const scy: number = sc.y;
        const cx: number = scx - ax;
        const cy: number = scy - ay;
        const area: number = bx * cy - by * cx;
        if (area === 0) continue;
        const second: number = (px * cy - py * cx) / area;
        if (second < 0) continue;
        const third: number = bxPyMinusByPx / area;
        if (third < 0 || second + third > 1) continue;
        const first: number = 1 - second - third;
        const spread: number =
          first * sqA + second * sqB + third * (scx * scx + scy * scy);
        // Samples on one circle have several such triangulations. Which one holds may not depend on
        // rounding or on the swing, so each sample counts as raised by less than any difference, the
        // first one the most. That leaves the triangle with the least part of the first that differs.
        const tie: number = TIE * (sqA + sqB + scx * scx + scy * scy);
        const lead: number = !found || spread < bestSpread - tie
          ? -1
          : spread > bestSpread + tie
            ? 1
            : firstDifference(
                [
                  [a, first],
                  [b, second],
                  [c, third],
                ],
                [
                  [s0, p0],
                  [s1, p1],
                  [s2, p2],
                ],
              );
        if (lead < 0) {
          found = true;
          bestSpread = spread;
          s0 = a;
          s1 = b;
          s2 = c;
          p0 = first;
          p1 = second;
          p2 = third;
          bx0 = (by - cy) / area;
          by0 = (cx - bx) / area;
          bx1 = cy / area;
          by1 = -cx / area;
          bx2 = -by / area;
          by2 = bx / area;
        }
      }
    }
  }

  if (found) {
    const r0: IAutoMovieRigRange = samples[s0]!.range;
    const r1: IAutoMovieRigRange = samples[s1]!.range;
    const r2: IAutoMovieRigRange = samples[s2]!.range;
    return {
      range: {
        least: p0 * r0.least + p1 * r1.least + p2 * r2.least,
        most: p0 * r0.most + p1 * r1.most + p2 * r2.most,
      },
      byX: {
        least: bx0 * r0.least + bx1 * r1.least + bx2 * r2.least,
        most: bx0 * r0.most + bx1 * r1.most + bx2 * r2.most,
      },
      byY: {
        least: by0 * r0.least + by1 * r1.least + by2 * r2.least,
        most: by0 * r0.most + by1 * r1.most + by2 * r2.most,
      },
    };
  }

  // Outside all triangles: project onto the nearest segment (or sample point).
  let nearest: number = Infinity;
  for (let a: number = 0; a < count; ++a) {
    const sa: IAutoMovieRigJointBall.ITwist = samples[a]!;
    const ax: number = sa.x;
    const ay: number = sa.y;
    const px: number = x - ax;
    const py: number = y - ay;
    const sqA: number = ax * ax + ay * ay;
    for (let b: number = a; b < count; ++b) {
      const sb: IAutoMovieRigJointBall.ITwist = samples[b]!;
      const sbx: number = sb.x;
      const sby: number = sb.y;
      const dx: number = sbx - ax;
      const dy: number = sby - ay;
      const length: number = dx * dx + dy * dy;
      const wanted: number =
        length === 0 ? 0 : (px * dx + py * dy) / length;
      const part: number = clamp(wanted, 0, 1);
      const ox: number = px - part * dx;
      const oy: number = py - part * dy;
      const away: number = ox * ox + oy * oy;
      if (found && away > nearest) continue;
      const first: number = 1 - part;
      const spread: number = first * sqA + part * (sbx * sbx + sby * sby);
      if (!found || away < nearest || (away === nearest &&
        spread < bestSpread)) {
        found = true;
        nearest = away;
        bestSpread = spread;
        const slopeX: number =
          length === 0 || part !== wanted ? 0 : dx / length;
        const slopeY: number =
          length === 0 || part !== wanted ? 0 : dy / length;
        s0 = a;
        s1 = b;
        p0 = first;
        p1 = part;
        bx0 = -slopeX;
        by0 = -slopeY;
        bx1 = slopeX;
        by1 = slopeY;
      }
    }
  }

  const r0: IAutoMovieRigRange = samples[s0]!.range;
  const r1: IAutoMovieRigRange = samples[s1]!.range;
  return {
    range: {
      least: p0 * r0.least + p1 * r1.least,
      most: p0 * r0.most + p1 * r1.most,
    },
    byX: {
      least: bx0 * r0.least + bx1 * r1.least,
      most: bx0 * r0.most + bx1 * r1.most,
    },
    byY: {
      least: by0 * r0.least + by1 * r1.least,
      most: by0 * r0.most + by1 * r1.most,
    },
  };
}

type Corners = readonly (readonly [sample: number, part: number])[];

/** How much more of the first sample with another part one triangle takes than the other. Both list theirs rising. */
function firstDifference(one: Corners, other: Corners): number {
  let i: number = 0;
  let j: number = 0;
  while (i < one.length || j < other.length) {
    const [mine, part] = one[i] ?? [Infinity, 0];
    const [theirs, share] = other[j] ?? [Infinity, 0];
    const difference: number = (mine <= theirs ? part : 0) -
      (theirs <= mine ? share : 0);
    if (Math.abs(difference) > TIE) return difference;
    if (mine <= theirs) ++i;
    if (theirs <= mine) ++j;
  }
  return 0;
}

/** Part of the squares, and of a whole, below which a difference is rounding. */
const TIE: number = 1e-12;

/** Degrees beyond which a swing is read as this one, so that its square stays a number. */
const FAR: number = 1e100;
