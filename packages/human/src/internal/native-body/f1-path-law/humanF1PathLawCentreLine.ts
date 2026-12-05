import type { IAutoMovieHumanConicLoft, IAutoMovieHumanConicRecentre, IAutoMovieHumanConicSection } from "@automovie/interface";
import type { AutoMovieHumanF1Centres } from "../../../generation/AutoMovieHumanF1Centres";
import { humanConicLoftReader } from "../../conic/conic-loft/humanConicLoftReader";
import { humanConicSectionResolve } from "../../conic/conic-section/humanConicSectionResolve";
import { humanF1CentresOffsets } from "../f1-centres/humanF1CentresOffsets";

/**
 * A family's loft-centre line as its shift from today's path at each knot (`AutoMovieHumanConicRecentre.ILine`).
 *
 * `path` is today's path: every shift is zero, which re-expresses the family as itself. `sections` is the line through the
 * sections' own centres, each the mean of its four guide extremes, smoothed along the path by a Gaussian of the given scale over the
 * knots (each weighted by the stretch of path it stands for), then drawn as the natural cubic through the knots, which is twice
 * differentiable. The default scale is the family's mean guide reach: a centre that wanders within less than the section's own radius
 * is the form of the skin there (a breast, a belly, a calf), which the outlines carry, and a path that followed it would bend the
 * section planes' origins as fast as the wall itself. A family on its median line keeps `v = 0`.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The section's centre by its four guide extremes; a normalized Gaussian average over arclength; the natural cubic through the knots (in `AutoMovieHumanConicRecentre.axis`).
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One centre per knot and one weighted average per knot.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts The `path` choice returns exact zeros; a negative scale is refused, and a scale of zero returns the raw centres unsmoothed.
 * @evidence contracts/development/implementation.md#efficient-algorithms Quadratic in the knot count, a few dozen.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Reads the centres once through `AutoMovieHumanF1Centres.offsets`.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns two fresh arrays.
 */
export function humanF1PathLawCentreLine(family: IAutoMovieHumanConicLoft.IFamily, choice: "path" | "sections", scale?: number): IAutoMovieHumanConicRecentre.ILine {
  if (choice === "path") return { u: family.knots.map((): number => 0), v: family.knots.map((): number => 0) };
  const read: (s: number) => number[] = humanConicLoftReader(
    family,
  );
  function reach(s: number): number {
    const chain: IAutoMovieHumanConicSection.IChain = humanConicSectionResolve(
      read(s),
      family.layout,
    );
    return chain.guides.reduce((sum: number, k: number): number => sum + Math.hypot(chain.input.points[k]![0], chain.input.points[k]![1]), 0) / chain.guides.length;
  }
  const knots: readonly number[] = family.knots;
  const width: number = scale ?? knots.reduce((sum: number, s: number): number => sum + reach(s), 0) / knots.length;
  if (width < 0) throw new Error("centre line needs a nonnegative smoothing scale");
  const centres: [number, number][] = humanF1CentresOffsets(family).map(
    (o: AutoMovieHumanF1Centres.IOffset): [number, number] => o.centroid,
  );
  const median: boolean = family.layout.mirror || family.layout.anchors.some((anchor: IAutoMovieHumanConicSection.IAnchor): boolean => anchor.mid === true);

  // Each knot stands for half the path to each neighbour, so unevenly spaced knots average as the path they sample.
  const span: number[] = knots.map(
    (s: number, k: number): number => ((knots[k + 1] ?? s) - (knots[k - 1] ?? s)) / 2,
  );
  function smoothed(component: 0 | 1): number[] {
    return knots.map((s: number, k: number): number => {
      if (width === 0) return centres[k]![component];
      let [sum, total]: [number, number] = [0, 0];
      knots.forEach((other: number, j: number): void => {
        const weight: number = span[j]! * Math.exp(-(((other - s) / width) ** 2) / 2);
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
