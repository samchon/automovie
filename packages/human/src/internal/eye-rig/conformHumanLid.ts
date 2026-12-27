import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

/**
 * How far skin at a stand-off from the globe rests on it: one within the thickness of a lid,
 * and none where the brow and the cheek begin.
 *
 * @param gap Distance from the surface of the globe, metres.
 */
export function conformHumanLid(gap: number): number {
  return 1 -
    AutoMovieGeometryUnitStepOperations.smoothstepBetween(INNER, OUTER, gap);
}

/**
 * ESTIMATE: the thickness of a lid over the globe, metres, within which a vertex
 * keeps its clearance off the globe fully. It measures the lid, so it does not follow
 * the size of the globe. The brow and the cheek stand off beyond `OUTER`.
 */
const INNER: number = 0.002;

/**
 * ESTIMATE: the stand-off from the globe at which a vertex no longer conforms to it,
 * metres. It does not follow the globe either. A larger value draws cheek and brow along
 * with the lid, and a smaller one folds the skin at the orbital rim.
 */
const OUTER: number = 0.004;
