import { EDGES_ACROSS } from "./EDGES_ACROSS";

/**
 * Read the edge of a surface that shows the outline of a solid, metres.
 *
 * @param width Width of the solid along one of its axes, metres.
 * @param widest Its greatest width, metres. A much thinner one has no outline of its own to show, but it must not
 *   fall between two corners, for which `thinEdge` gives the edge.
 */
export function edgeAcross(width: number, widest: number): number {
  return Math.max(width, FLAT * widest) / EDGES_ACROSS;
}

/** Share of the greatest width of a solid below which the outline of its least one is not looked at. */
const FLAT: number = 0.1;
