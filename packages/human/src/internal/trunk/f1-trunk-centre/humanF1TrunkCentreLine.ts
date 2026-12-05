import { AutoMovieEngineViewChain } from "@automovie/engine";
import type { IAutoMovieHumanConicLoft, IAutoMovieHumanConicRecentre, IAutoMovieHumanConicSection } from "@automovie/interface";
import { HUMAN_F1_TRUNK_CENTRE_SCALE_SHARE } from "./HUMAN_F1_TRUNK_CENTRE_SCALE_SHARE";
import { humanConicLoftReader } from "../../conic/conic-loft/humanConicLoftReader";
import { humanConicSectionResolve } from "../../conic/conic-section/humanConicSectionResolve";
import { humanF1TrunkCentreCentroid } from "./humanF1TrunkCentreCentroid";
import { AutoMovieHumanF1Trunk } from "../../native-body/AutoMovieHumanF1Trunk";


/**
 * A family's centre line as its shift from the family's path at each knot: the sections' area centroids, averaged along the path by
 * a Gaussian of `share` of the family's mean guide reach over the knots (each weighted by the stretch of path it stands for), to a
 * hundredth of a millimetre, the precision the family's own knot values are stored at. A family on its median line keeps `v = 0`.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The section's own centre is its area's centroid; a normalized Gaussian average over arclength; the natural cubic through the knots is drawn by `AutoMovieHumanConicRecentre.axis`.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One centroid and one reach per knot, then one weighted average per knot.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A negative share is refused, and a share of zero returns the centroids unsmoothed; a bilateral family's `v` is exactly zero, not a small average.
 * @evidence contracts/development/implementation.md#efficient-algorithms Quadratic in the knot count, a few dozen, after one section read per knot.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Each knot's section is resolved once for its centroid and its reach.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns two fresh arrays.
 */
export function humanF1TrunkCentreLine(family: IAutoMovieHumanConicLoft.IFamily = AutoMovieHumanF1Trunk, share: number = HUMAN_F1_TRUNK_CENTRE_SCALE_SHARE): IAutoMovieHumanConicRecentre.ILine {
  if (share < 0) throw new Error("trunk centre: the smoothing share must be nonnegative");
  const knots: readonly number[] = family.knots;
  const read: (s: number) => number[] = humanConicLoftReader(
    family,
  );
  const centres: [number, number][] = [];
  let reach: number = 0;
  for (const s of knots) {
    const chain: IAutoMovieHumanConicSection.IChain = humanConicSectionResolve(
      read(s),
      family.layout,
    );
    centres.push(humanF1TrunkCentreCentroid(AutoMovieEngineViewChain.of(chain.input)));
    reach += chain.guides.reduce((sum: number, k: number): number => sum + Math.hypot(chain.input.points[k]![0], chain.input.points[k]![1]), 0) / chain.guides.length;
  }
  const width: number = (share * reach) / knots.length;
  const median: boolean = family.layout.mirror || family.layout.anchors.some((anchor: IAutoMovieHumanConicSection.IAnchor): boolean => anchor.mid === true);

  // Each knot stands for half the path to each neighbour, so unevenly spaced knots average as the path they sample.
  const span: number[] = knots.map(
    (s: number, k: number): number => ((knots[k + 1] ?? s) - (knots[k - 1] ?? s)) / 2,
  );
  function smoothed(component: 0 | 1): number[] {
    return knots.map((s: number, k: number): number => {
      let [sum, total]: [number, number] = [0, 0];
      knots.forEach((other: number, j: number): void => {
        const weight: number = width === 0
          ? j === k
            ? 1
            : 0
          : span[j]! * Math.exp(-(((other - s) / width) ** 2) / 2);
        sum += weight * centres[j]![component];
        total += weight;
      });
      return Math.round((100 * sum) / total) / 100;
    });
  }
  return {
    u: smoothed(0),
    v: median ? knots.map((): number => 0) : smoothed(1),
  };
}
