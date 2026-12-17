import { createHumanSkinWeldTable } from "./createHumanSkinWeldTable";
import { groupCoincidentHumanSkinVertices } from "./groupCoincidentHumanSkinVertices";

/**
 * Build independent weight and physical aliases on the retained surface.
 * A nanometre cell can straddle a weight-grid boundary. Neither grid
 * determines the other, but their probes have disjoint lifetimes.
 */
export function prepareHumanSkinWelds(positions: readonly number[]): {
  micro: Int32Array;
  nano: Int32Array;
} {
  const table: Int32Array = createHumanSkinWeldTable(positions.length / 3);
  return {
    micro: groupCoincidentHumanSkinVertices(positions, 1e5, table),
    nano: groupCoincidentHumanSkinVertices(positions, 1e9, table),
  };
}
