import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicRecentre,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

import { humanConicLoftReader } from "../../conic/conic-loft/humanConicLoftReader";
import { humanConicSectionResolve } from "../../conic/conic-section/humanConicSectionResolve";

/**
 * Compute a conic family's loft centre-line shift `(u, v)` at each knot as
 * either the unshifted path (`"path"`) or a path-arclength Gaussian-smoothed
 * line through each section's guide-extreme centroid (`"sections"`).
 *
 * Mathematical basis (`Derived`):
 * - Each section's raw centroid is the arithmetic mean of its four guide
 *   extremes in the section chart.
 * - Each knot `s_j` carries trapezoidal arclength weight
 *   `w_j = (s_{j+1} - s_{j-1}) / 2` so unevenly spaced knots integrate
 *   uniformly over path arclength.
 * - Smoothing kernel is `w_j * exp(-0.5 * ((s_j - s_k) / sigma)^2)`,
 *   defaulting `sigma` to the family's mean guide reach so local surface
 *   anatomy (belly, calf, breast) stays on the outlines rather than bending
 *   the loft path.
 * - Families with bilateral mirror or mid-plane symmetry enforce exact
 *   `v_k = 0` along the median plane.
 */
export function computeHumanSectionCentreLine(
  family: IAutoMovieHumanConicLoft.IFamily,
  choice: "path" | "sections",
  scale?: number,
): IAutoMovieHumanConicRecentre.ILine {
  if (choice === "path")
    return {
      u: family.knots.map((): number => 0),
      v: family.knots.map((): number => 0),
    };
  const read: (s: number) => number[] = humanConicLoftReader(family);
  const knots: readonly number[] = family.knots;
  const centres: [number, number][] = [];
  let totalReach: number = 0;
  for (const s of knots) {
    const chain: IAutoMovieHumanConicSection.IChain = humanConicSectionResolve(
      read(s),
      family.layout,
    );
    const guides: [number, number][] = chain.guides.map(
      (k: number): [number, number] => [
        chain.input.points[k]![0],
        chain.input.points[k]![1],
      ],
    );
    if (guides.length !== 4)
      throw new Error(
        "a section of " +
          family.name +
          " has " +
          guides.length +
          " guides, four expected",
      );
    totalReach +=
      guides.reduce(
        (sum: number, p: [number, number]): number =>
          sum + Math.hypot(p[0], p[1]),
        0,
      ) / 4;
    centres.push([
      (guides[0]![0] + guides[1]![0] + guides[2]![0] + guides[3]![0]) / 4,
      (guides[0]![1] + guides[1]![1] + guides[2]![1] + guides[3]![1]) / 4,
    ]);
  }
  const width: number = scale ?? totalReach / knots.length;
  if (width < 0)
    throw new Error("centre line needs a nonnegative smoothing scale");
  const median: boolean =
    family.layout.mirror ||
    family.layout.anchors.some(
      (anchor: IAutoMovieHumanConicSection.IAnchor): boolean =>
        anchor.mid === true,
    );
  const span: number[] = knots.map(
    (s: number, k: number): number =>
      ((knots[k + 1] ?? s) - (knots[k - 1] ?? s)) / 2,
  );
  function smoothed(component: 0 | 1): number[] {
    return knots.map((s: number, k: number): number => {
      if (width === 0) return centres[k]![component];
      let sum: number = 0;
      let total: number = 0;
      knots.forEach((other: number, j: number): void => {
        const weight: number =
          span[j]! * Math.exp(-(((other - s) / width) ** 2) / 2);
        sum += weight * centres[j]![component];
        total += weight;
      });
      return sum / total;
    });
  }
  return {
    u: smoothed(0),
    v: median ? knots.map((): number => 0) : smoothed(1),
  };
}
