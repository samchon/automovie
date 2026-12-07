import type { IAutoMovieViewSection } from "@automovie/interface";

import { speed } from "../engineConicArc/speed";
import type { IDomain } from "./IDomain";
import type { IPanel } from "./IPanel";
import { endLength } from "./endLength";
import { panel } from "./panel";

/** Measure native-piece arclength in an optional diagonal axis-scale metric. */
export function length(
  section: Pick<IAutoMovieViewSection.ISection, "conics">,
  axisScale: readonly [number, number] = [1, 1],
  tolerance: number = 1e-7,
): number | null {
  if (section.conics.failure !== null) return null;
  if (
    axisScale.some((value: number): boolean => value === 0) ||
    tolerance <= 0
  )
    return null;
  const scale: readonly [number, number] = [
    Math.abs(axisScale[0]),
    Math.abs(axisScale[1]),
  ];
  const domains: IDomain[] = [];
  let total: number = 0;
  for (const [q, arc] of section.conics.quarters.entries()) {
    // These coefficients scale the existing velocity only; no source preparation reads them.
    const derivativeLengths: readonly [number, number] = [
      arc.extents[0] * scale[q % 2]!,
      arc.extents[1] * scale[(q + 1) % 2]!,
    ];
    if (derivativeLengths.some((value: number): boolean => value <= 0))
      return null;
    for (const [end, patch] of [arc.start, arc.end].entries())
      if (patch !== null) {
        const measured: number | null = endLength(patch, tolerance / 16, [
          scale[(q + end) % 2]!,
          scale[(q + end + 1) % 2]!,
        ]);
        if (measured === null) return null;
        total += measured;
      }

    // The quadrature node's absolute rounding near t=1 becomes a relative
    // O(epsilon*w) error in 1-t on a w-weight boundary layer. Reflect before
    // forming nodes, retaining each end's native distance directly instead.
    for (const reverse of [false, true]) {
      const lo: number = (reverse ? arc.end : arc.start)?.native ?? 0;
      const parameters: number[] = arc.parameters
        .map((t: number): number => (reverse ? 1 - t : t))
        .filter((t: number): boolean => t > lo && t < 0.5);
      domains.push({
        anchors: [
          lo,
          ...parameters.sort((a: number, b: number): number => a - b),
          0.5,
        ],
        speed: (t: number): number =>
          speed(
            derivativeLengths[reverse ? 1 : 0],
            derivativeLengths[reverse ? 0 : 1],
            arc.shoulder,
            t,
          ),
      });
    }
  }
  let visits: number = 0;
  for (const domain of domains)
    for (let i: number = 1; i < domain.anchors.length; i++) {
      const a: number = domain.anchors[i - 1]!;
      const b: number = domain.anchors[i]!;
      if (b <= a) return null;
      const pending: IPanel[] = [
        {
          a,
          b,
          coarse: panel(domain.speed, a, b),
          tolerance:
            tolerance / 2 / (domains.length * (domain.anchors.length - 1)),
          depth: 0,
        },
      ];
      while (pending.length > 0) {
        if (++visits > 8192) return null;
        const current: IPanel = pending.pop()!;
        const middle: number = (current.a + current.b) / 2;
        const left: number = panel(domain.speed, current.a, middle);
        const right: number = panel(domain.speed, middle, current.b);
        const fine: number = left + right;
        const floor: number =
          64 *
          Number.EPSILON *
          (Math.abs(current.coarse) + Math.abs(left) + Math.abs(right));
        if (
          Math.abs(fine - current.coarse) <=
          Math.max(current.tolerance, floor)
        )
          total += fine;
        else {
          if (
            current.depth >= 24 ||
            middle === current.a ||
            middle === current.b
          )
            return null;
          pending.push(
            {
              a: middle,
              b: current.b,
              coarse: right,
              tolerance: current.tolerance / 2,
              depth: current.depth + 1,
            },
            {
              a: current.a,
              b: middle,
              coarse: left,
              tolerance: current.tolerance / 2,
              depth: current.depth + 1,
            },
          );
        }
      }
    }
  return total > 0 ? total : null;
}
