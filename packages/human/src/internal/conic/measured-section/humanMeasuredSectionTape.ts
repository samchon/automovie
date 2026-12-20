import { AutoMovieGeometryConicArc, AutoMovieGeometryCurve } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieViewChain,
} from "@automovie/interface";

/**
 * Integrate a convex chain of cardinal contacts and nested medians in mm.
 *
 * An axis-aligned corner uses Core's scalar speed. A median can tilt the
 * control triangle, so integrate its two velocity components directly.
 * Refine each arc independently so opposite errors cannot cancel. This
 * estimate guides the inverse. The final check uses geometric enclosures.
 */
export function humanMeasuredSectionTape(
  section: IAutoMovieViewChain.ISection,
): number {
  let total: number = 0;
  const lengths: number[] = [];
  // Core consumes each derivative synchronously by reading its norm. This
  // tuple never leaves the call and can serve every node of every panel.
  const velocity: AutoMovieVector3Tuple = [0, 0, 0];
  for (const [index, arc] of section.arcs.entries()) {
    if (!corner(arc)) {
      total += integrate(arc, false, 0, 0.5) + integrate(arc, true, 0, 0.5);
      continue;
    }
    const a: number = Math.abs(arc.start[0] - arc.end[0]);
    const b: number = Math.abs(arc.start[1] - arc.end[1]);
    const shoulder: number = section.input.shoulders[index]!;
    // A reflected quadrant or a repeated section needs only one integral.
    let shared: number | undefined;
    for (let j: number = 0; j < index; ++j) {
      const other: IAutoMovieViewChain.IArc = section.arcs[j]!;
      if (other.weight !== arc.weight || lengths[j] === undefined) continue;
      const x: number = Math.abs(other.start[0] - other.end[0]);
      const y: number = Math.abs(other.start[1] - other.end[1]);
      if ((x === a && y === b) || (x === b && y === a)) {
        shared = lengths[j]!;
        break;
      }
    }
    const length: number = shared ?? quarter(a, b, shoulder);
    lengths[index] = length;
    total += length;
  }
  return total;

  function corner(arc: IAutoMovieViewChain.IArc): boolean {
    return (
      (arc.start[0] === arc.control[0] && arc.end[1] === arc.control[1]) ||
      (arc.start[1] === arc.control[1] && arc.end[0] === arc.control[0])
    );
  }

  function integrate(
    arc: IAutoMovieViewChain.IArc,
    reverse: boolean,
    start: number,
    end: number,
  ): number {
    const p: AutoMovieVector2Tuple = reverse ? arc.end : arc.start;
    const q: AutoMovieVector2Tuple = reverse ? arc.start : arc.end;
    const w: number = arc.weight;
    const ux: number = arc.control[0] - p[0];
    const uy: number = arc.control[1] - p[1];
    const vx: number = q[0] - arc.control[0];
    const vy: number = q[1] - arc.control[1];
    // Differentiate the homogeneous quadratic before division. Factoring
    // the two legs removes dependence on the global coordinate origin.
    return panel(start, end, (t: number): AutoMovieVector3Tuple => {
      const s: number = 1 - t;
      const d: number = s * s + 2 * w * s * t + t * t;
      const u: number = s * (w * s + t);
      const v: number = t * (w * t + s);
      const scale: number = 2 / (d * d);
      velocity[0] = scale * (u * ux + v * vx);
      velocity[1] = scale * (u * uy + v * vy);
      return velocity;
    });
  }

  function quarter(a: number, b: number, shoulder: number): number {
    // Reflect the second half to resolve short boundary layers without
    // subtracting nearly equal parameters close to the second endpoint.
    const first: number = half(a, b);
    return first + (a === b ? first : half(b, a));

    function half(x: number, y: number): number {
      velocity[1] = 0;
      return panel(0, 0.5, (t: number): AutoMovieVector3Tuple => {
        velocity[0] = AutoMovieGeometryConicArc.speed(x, y, shoulder, t);
        return velocity;
      });
    }
  }

  function panel(
    start: number,
    end: number,
    derivative: (t: number) => AutoMovieVector3Tuple,
  ): number {
    const { lengthMm, differenceMm } = AutoMovieGeometryCurve.measureCurveLength64([
      { domain: { start, end }, derivative },
    ]);
    // Cover the two norms and the two sums of eight and sixteen nodes.
    if (differenceMm <= 64 * Number.EPSILON * lengthMm) return lengthMm;
    const middle: number = (start + end) / 2;
    if (end - start <= Number.EPSILON)
      throw new Error("girth closure: conic quadrature did not converge");
    return panel(start, middle, derivative) + panel(middle, end, derivative);
  }
}
