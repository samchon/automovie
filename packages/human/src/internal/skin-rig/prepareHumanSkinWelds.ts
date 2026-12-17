import { chainCoincidentHumanSkinVertices } from "./chainCoincidentHumanSkinVertices";
import { createHumanSkinWeldTable } from "./createHumanSkinWeldTable";
import { groupCoincidentHumanSkinVertices } from "./groupCoincidentHumanSkinVertices";

/**
 * Build independent smoothing and physical aliases on the retained surface.
 * A nanometre cell can straddle a smoothing boundary. Neither grid determines
 * the other, but their probes and the group scatter have disjoint lifetimes.
 */
export function prepareHumanSkinWelds(positions: readonly number[]): {
  micro: Int32Array;
  nano: Int32Array;
  groups: Int32Array[];
} {
  const table: Int32Array = createHumanSkinWeldTable(positions.length / 3);
  const micro: Int32Array = groupCoincidentHumanSkinVertices(
    positions,
    1e5,
    table,
  );
  const nano: Int32Array = groupCoincidentHumanSkinVertices(
    positions,
    1e9,
    table,
  );
  return {
    micro,
    nano,
    groups: chainCoincidentHumanSkinVertices(micro, table),
  };
}
