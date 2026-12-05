import type { ITennisStripMesh } from "./ITennisStripMesh";

/**
 * An empty strip mesh for one finish of a tennis string bed, net or binding.
 */
export function createTennisStripMesh(): ITennisStripMesh {
  return {
    positions: [],
    indices: [],
    normals: null,
    uvs: null,
    skin: null,
  };
}
