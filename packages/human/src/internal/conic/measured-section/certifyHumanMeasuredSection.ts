import type { IAutoMovieViewChain } from "@automovie/interface";

/**
 * Verify a solved tape by enclosing the stored convex arcs independently of
 * quadrature. The relative numerical budget is half the binary64 significand
 * in bits. It applies to the girth in mm, never to a subject measurement.
 *
 * Over [u,v] the rational blossom at (u,v) is the tangent intersection.
 * Join the two endpoints for a lower bound and go via that intersection
 * for an upper bound. Convex perimeter is monotone under containment after
 * closing both curves by the same chord. Factor out v-u before evaluating
 * distances so even the last tiny chord uses positive leg coefficients.
 * See Gravesen, Adaptive subdivision and the length and energy of Bézier
 * curves (1997), doi:10.1016/0925-7721(95)00054-2. Only the geometric
 * bounds apply here, independent of polynomial length estimators.
 *
 * @throws Error if the target misses the enclosure budget or the precision
 *   needed to verify it is unavailable.
 */
export function certifyHumanMeasuredSection(
  section: IAutoMovieViewChain.ISection,
  target: number,
): void {
  const tolerance: number = Math.sqrt(Number.EPSILON) * target;
  let low: number = 0;
  let high: number = 0;
  let firstX: number = 0;
  let firstY: number = 0;
  let lastX: number = 0;
  let lastY: number = 0;
  for (const arc of section.arcs) {
    const ux: number = arc.control[0] - arc.start[0];
    const uy: number = arc.control[1] - arc.start[1];
    const vx: number = arc.end[0] - arc.control[0];
    const vy: number = arc.end[1] - arc.control[1];
    const a: number = Math.abs(ux) + Math.abs(uy);
    const b: number = Math.abs(vx) + Math.abs(vy);
    const w: number = arc.weight;
    // Keep all nonzero products, including squared lengths, normal for
    // dyadic steps down to 2^-30 and the admitted shoulder interval.
    if (
      !(a >= 1e-100 && a <= 1e100 && b >= 1e-100 && b <= 1e100 &&
        w >= 1 / 64 && w <= 8)
    )
      throw new Error("girth closure: unrepresentable conic bound");
    checkTurn(ux, uy, vx, vy);
    // Allocate the arc's budget by parameter width. The chord between its
    // endpoints is a lower bound on its length. Leave half for rounding,
    // and check the full perimeter against the original budget below.
    const budget: number = Math.sqrt(Number.EPSILON) * norm(ux + vx, uy + vy) /
      2;
    let step: number = 1;
    let chord: number = 0;
    let polygon: number = 0;
    let denominator: number = 1;
    let tangent: number = norm(ux, uy) * w;
    let u: number = 0;
    let count: number = 0;
    while (u < 1) {
      const v: number = u + step;
      const s: number = 1 - u;
      const t: number = 1 - v;
      const cross: number = s * v + t * u;
      const middle: number = s * t + w * cross + u * v;
      const end: number = t * t + 2 * w * t * v + v * v;
      const left: number = t * (v + w * t);
      const right: number = v * (t + w * v);
      const next: number = norm(left * ux + right * vx, left * uy + right * vy) /
        end;
      const p: number = cross + 2 * w * s * t;
      const q: number = cross + 2 * w * u * v;
      const x: number = p * ux + q * vx;
      const y: number = p * uy + q * vy;
      const lower: number = norm(x, y) / (denominator * end);
      const upper: number = (tangent + next) / middle;
      const gap: number = upper - lower;
      if (gap > budget) {
        if (step <= 1 / 1073741824)
          throw new Error("girth closure: conic bound did not converge");
        step /= 2;
        continue;
      }
      if (++count > 65536)
        throw new Error("girth closure: conic bound exhausted its work");
      // The incident chords must still turn left at each stored control
      // join. Interior chords turn left by convexity of this triangle.
      if (u === 0) {
        if (low === 0) {
          firstX = x;
          firstY = y;
        } else checkTurn(lastX, lastY, x, y);
      }
      if (v === 1) {
        lastX = x;
        lastY = y;
      }
      chord += step * lower;
      polygon += step * upper;
      denominator = end;
      tangent = next;
      u = v;
      // The local chord deficit per unit parameter scales quadratically
      // with width on a regular arc. Always test a larger step anew.
      if (gap < budget / 4) step = Math.min(2 * step, 1 - u);
      else step = Math.min(step, 1 - u);
    }
    // Bound signed vector sums by the same coefficients on L1 leg
    // lengths. These integrate to a+b. Allow 64 rounding factors per
    // path, count additions and accumulation across the full chain.
    const margin: number = (count +
      64 +
      section.arcs.length) *
      Number.EPSILON *
      (a +
      b);
    low += chord - margin;
    high += polygon + margin;
  }
  checkTurn(lastX, lastY, firstX, firstY);
  if (!(low >= target - tolerance && high <= target + tolerance))
    throw new Error("girth closure: target outside certified tape tolerance");

  function norm(x: number, y: number): number {
    const squared: number = x * x + y * y;
    const length: number = Math.sqrt(squared);
    if (!(Math.abs(length * length - squared) <= 4 * Number.EPSILON * squared))
      throw new Error("girth closure: unreliable distance");
    return length;
  }

  function checkTurn(ax: number, ay: number, bx: number, by: number): void {
    const scale: number = (Math.abs(ax) +
      Math.abs(ay)) *
      (Math.abs(bx) +
      Math.abs(by));
    if (!(ax * by - ay * bx > 64 * Number.EPSILON * scale))
      throw new Error("girth closure: cannot verify a convex turn");
  }
}
