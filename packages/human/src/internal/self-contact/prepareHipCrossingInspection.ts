import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { viewPreparedMesh } from "../skin-rig/archive/viewPreparedMesh";
import { prepareRegionalCrossingInspection } from "./prepareRegionalCrossingInspection";

/**
 * Freeze the rest-space slab from the lower knee pivot to the lumbar pivot.
 * Keep whole triangles straddling either plane, including the pelvic saddle.
 * The query retains the skin's physical aliases and original material indices.
 */
export function prepareHipCrossingInspection(skin: IAutoMovieHumanPreparedSkin) {
  const mesh = viewPreparedMesh(skin.bodyMesh);
  const { positions, indices } = mesh;
  if (!indices) throw new Error("Hip inspection requires indexed skin.");
  function height(name: string): number {
    const pivot = skin.restBones.find((row) => row.bone === name);
    if (!pivot) throw new Error(`Missing hip inspection pivot ${name}.`);
    return pivot.worldPosition.y;
  }
  const low = Math.min(height("leftLowerLeg"), height("rightLowerLeg"));
  const high = height("spine");
  const selected: number[] = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]!, b = indices[i + 1]!, c = indices[i + 2]!;
    const y = positions[3 * a + 1]!, z = positions[3 * b + 1]!, w = positions[3 * c + 1]!;
    if (Math.max(y, z, w) >= low && Math.min(y, z, w) <= high)
      selected.push(a, b, c);
  }
  if (!selected.length || high <= low) throw new Error("Empty hip inspection slab.");
  return prepareRegionalCrossingInspection(skin, selected, "human.hip-crossings");
}
