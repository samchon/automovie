import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { viewPreparedMesh } from "../skin-rig/archive/viewPreparedMesh";
import { prepareRegionalCrossingInspection } from "./prepareRegionalCrossingInspection";

/** Include the adjacent chest in the crossing query. Measure area only on
 * triangles influenced by a humerus, including its axial twist carriers. */
export function prepareArmCrossingInspection(skin: IAutoMovieHumanPreparedSkin) {
  const { positions, indices, skin: binding } = viewPreparedMesh(skin.bodyMesh);
  if (!indices || !binding) throw new Error("Arm inspection requires indexed skin weights.");
  const { joints, boneIndices, weights, influences = 4 } = binding;
  const groups = joints.map((bone) =>
    bone.startsWith("rightUpperArm") || bone.startsWith("leftUpperArm") ? 2 :
    bone === "rightShoulder" || bone === "leftShoulder" ||
    bone === "chest" || bone === "upperChest" ? 1 : 0);
  const region = new Uint8Array(positions.length / 3);
  for (let i = 0; i < region.length; ++i)
    for (let k = influences * i; k < influences * (i + 1); ++k)
      if (weights[k]! > 0) region[i] = Math.max(region[i]!, groups[boneIndices[k]!]!);
  const selected: number[] = [];
  const arm: number[] = [];
  for (let h = 0; h < indices.length; h += 3) {
    const a = indices[h]!, b = indices[h + 1]!, c = indices[h + 2]!;
    const group = Math.max(region[a]!, region[b]!, region[c]!);
    if (group === 2) arm.push(selected.length);
    if (group) selected.push(a, b, c);
  }
  if (!arm.length) throw new Error("Empty upper arm inspection.");
  const rest = Float64Array.from(arm, (offset) => twiceArea(positions, selected, offset));
  return prepareRegionalCrossingInspection(skin, selected, "human.arm-crossings", (posed, name) => {
    let compressed = 0, minimum = Infinity, worst = -1;
    for (let i = 0; i < arm.length; ++i) {
      if (rest[i] === 0) continue;
      const ratio = twiceArea(posed, selected, arm[i]!) / rest[i]!;
      // Keep the same screening threshold as the SOMA-X calibration.
      if (ratio < 0.33) ++compressed;
      if (ratio < minimum) {
        minimum = ratio;
        worst = arm[i]!;
      }
    }
    if (!compressed) return [];
    const corners = selected.slice(worst, worst + 3).map((vertex) => ({ vertex, ...skin.coordinate(vertex) }));
    return [{
      check: "human.arm-compression", key: name, code: "area-loss",
      category: "warning", confidence: "candidate", paths: [],
      message: `${name}: ${compressed} upper arm triangles below 33% of rest area. Minimum ${minimum} at ${JSON.stringify(corners)}`,
      witness: { measurements: [
        { name: "compressed", value: compressed, unit: "triangles" },
        { name: "selection", value: arm.length, unit: "triangles" },
        { name: "minimum", value: minimum, unit: "ratio" },
      ] },
    }];
  });
}

function twiceArea(p: ArrayLike<number>, indices: readonly number[], offset: number): number {
  const a = 3 * indices[offset]!, b = 3 * indices[offset + 1]!, c = 3 * indices[offset + 2]!;
  const ux = p[b]! - p[a]!, uy = p[b + 1]! - p[a + 1]!, uz = p[b + 2]! - p[a + 2]!;
  const vx = p[c]! - p[a]!, vy = p[c + 1]! - p[a + 1]!, vz = p[c + 2]! - p[a + 2]!;
  return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
}
