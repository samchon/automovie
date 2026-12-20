import { AutoMovieGeometryViewChain } from "@automovie/geometry";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicRecentre,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

import { humanConicLoftReader } from "../../conic/conic-loft/humanConicLoftReader";
import { humanConicSectionResolve } from "../../conic/conic-section/humanConicSectionResolve";
import type { IHumanTrunkCentreParams } from "./IHumanTrunkCentreParams";
import { computeHumanSectionCentroid } from "./computeHumanSectionCentroid";

/**
 * Compute a conic family's Gaussian-smoothed area-centroid centre line as its
 * shift `[u, v]` (mm) from the base path at every knot.
 *
 * Mathematical basis:
 * - Each knot's area centroid is computed via `computeHumanSectionCentroid`
 *   (`Derived`), and dual arclength weights `span_k = (s_{k+1} - s_{k-1}) / 2`
 *   compensate for uneven knot spacing.
 * - Normalized Gaussian kernel smoothing with standard deviation
 *   `sigma = params.scaleShare * meanGuideReach` scales smoothly with subject
 *   size (`ESTIMATE` smoothing share).
 * - Bilateral or median-anchored layouts enforce exact `v = 0` (`Derived`
 *   symmetry).
 *
 * @param family Conic loft family to analyse.
 * @param params Injectable smoothing, quadrature, and quantization parameters.
 * @returns Shift line `{ u, v }` sampled at `family.knots`.
 */
export function buildHumanTrunkCentreLine(
  family: IAutoMovieHumanConicLoft.IFamily,
  params: IHumanTrunkCentreParams,
): IAutoMovieHumanConicRecentre.ILine {
  if (params.scaleShare < 0)
    throw new Error("trunk centre: the smoothing share must be nonnegative");
  if (
    !Number.isInteger(params.quadraturePhases) ||
    params.quadraturePhases < 16
  )
    throw new Error("trunk centre quadraturePhases must be an integer >= 16");
  if (params.quantizationStepMm < 0)
    throw new Error("trunk centre quantizationStepMm must be non-negative");

  const knots: readonly number[] = family.knots;
  const read: (s: number) => number[] = humanConicLoftReader(family);
  const centres: [number, number][] = [];
  let reach: number = 0;
  for (const s of knots) {
    const chain: IAutoMovieHumanConicSection.IChain = humanConicSectionResolve(
      read(s),
      family.layout,
    );
    centres.push(
      computeHumanSectionCentroid(
        AutoMovieGeometryViewChain.of(chain.input),
        params.quadraturePhases,
      ),
    );
    reach +=
      chain.guides.reduce(
        (sum: number, k: number): number =>
          sum + Math.hypot(chain.input.points[k]![0], chain.input.points[k]![1]),
        0,
      ) / chain.guides.length;
  }

  const width: number = (params.scaleShare * reach) / knots.length;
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
      let sum: number = 0;
      let total: number = 0;
      knots.forEach((other: number, j: number): void => {
        const weight: number =
          width === 0
            ? j === k
              ? 1
              : 0
            : span[j]! * Math.exp(-(((other - s) / width) ** 2) / 2);
        sum += weight * centres[j]![component];
        total += weight;
      });
      const raw: number = sum / total;
      if (params.quantizationStepMm === 0) return raw;
      const inv: number = 1 / params.quantizationStepMm;
      return Math.round(raw * inv) / inv;
    });
  }

  return {
    u: smoothed(0),
    v: median ? knots.map((): number => 0) : smoothed(1),
  };
}
