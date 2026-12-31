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

  const xs: Float64Array = new Float64Array(count);
  const ys: Float64Array = new Float64Array(count);
  const sq: Float64Array = new Float64Array(count);
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  for (let i: number = 0; i < count; ++i) {
    const sample: IAutoMovieRigJointBall.ITwist = samples[i]!;
    const sx: number = sample.x;
    const sy: number = sample.y;
    xs[i] = sx;
    ys[i] = sy;
    sq[i] = sx * sx + sy * sy;
    if (sx < minX) minX = sx;
    if (sx > maxX) maxX = sx;
    if (sy < minY) minY = sy;
    if (sy > maxY) maxY = sy;
  }

  // Search for the best enclosing triangle without per-triple heap allocations.
  // Any point outside the sample bounding box cannot lie in any sample triangle.
  if (count >= 3 && x >= minX && x <= maxX && y >= minY && y <= maxY) {
    for (let a: number = 0; a < count; ++a) {
      const ax: number = xs[a]!;
      const ay: number = ys[a]!;
      const px: number = x - ax;
      const py: number = y - ay;
      const sqA: number = sq[a]!;
      for (let b: number = a + 1; b < count; ++b) {
        const bx: number = xs[b]! - ax;
        const by: number = ys[b]! - ay;
        const sqB: number = sq[b]!;
        const bxPyMinusByPx: number = bx * py - by * px;
        for (let c: number = b + 1; c < count; ++c) {
          const cx: number = xs[c]! - ax;
          const cy: number = ys[c]! - ay;
          const area: number = bx * cy - by * cx;
          if (area === 0) continue;
          if (area > 0) {
            if (bxPyMinusByPx < 0) continue;
          } else if (bxPyMinusByPx > 0) {
            continue;
          }
          const numSecond: number = px * cy - py * cx;
          if (area > 0) {
            if (numSecond < 0) continue;
          } else if (numSecond > 0) {
            continue;
          }
          const second: number = numSecond / area;
          if (second < 0) continue;
          const third: number = bxPyMinusByPx / area;
          if (third < 0 || second + third > 1) continue;
          const first: number = 1 - second - third;
          const sqC: number = sq[c]!;
          const spread: number = first * sqA + second * sqB + third * sqC;
          // Samples on one circle have several such triangulations. Which one holds may not depend on
          // rounding or on the swing, so each sample counts as raised by less than any difference, the
          // first one the most. That leaves the triangle with the least part of the first that differs.
          const tie: number = TIE * (sqA + sqB + sqC);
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
    const ax: number = xs[a]!;
    const ay: number = ys[a]!;
    const px: number = x - ax;
    const py: number = y - ay;
    const sqA: number = sq[a]!;
    for (let b: number = a; b < count; ++b) {
      const dx: number = xs[b]! - ax;
      const dy: number = ys[b]! - ay;
      const length: number = dx * dx + dy * dy;
      const wanted: number =
        length === 0 ? 0 : (px * dx + py * dy) / length;
      const part: number = clamp(wanted, 0, 1);
      const ox: number = px - part * dx;
      const oy: number = py - part * dy;
      const away: number = ox * ox + oy * oy;
      if (found && away > nearest) continue;
      const first: number = 1 - part;
      const spread: number = first * sqA + part * sq[b]!;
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
