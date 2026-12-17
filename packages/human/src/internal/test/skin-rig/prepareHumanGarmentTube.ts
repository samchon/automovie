import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { prepareHumanSkin } from "../../skin-rig/prepareHumanSkin";
import { createHumanSkinTubeFace } from "./createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "./createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "./createHumanSkinTubeMesh";

/**
 * Give the tube rig a continuous garment test surface. Its ordinary trunk
 * ends inside the pelvic region and intersects both open leg tubes. Here the
 * trunk extends below the entire cut and the limbs move on separate axes.
 * The moving thigh panels and chest use the original skin rig.
 */
export function prepareHumanGarmentTube(): IAutoMovieHumanPreparedSkin {
  const mesh: ReturnType<typeof createHumanSkinTubeMesh> = createHumanSkinTubeMesh();
  const { positions, coordinates, owners } = mesh;
  for (let i: number = 0; i < positions.length; i += 3) {
    const owner: string = owners[coordinates[i]!]!;
    const y: number = positions[i + 1]!;
    const side: number = owner.endsWith(".mirror") ? -1 : 1;
    if (owner === "trunk") {
      // A 90 mm radius leaves clearance to the moving limb tubes.
      const factor: number = 0.09 / Math.hypot(positions[i]!, positions[i + 2]!);
      positions[i]! *= factor;
      positions[i + 2]! *= factor;
      positions[i + 1] = 1.64 - (1.64 - y) * (1.64 - 0.67) / (1.64 - 0.86);
    } else if (/^(?:root\.)?arm(?:\.mirror)?$/u.test(owner)) {
      positions[i + 2]! += side * Math.min(0.15, Math.max(0, y - 1.1));
    } else if (/^(?:band\.)?leg(?:\.mirror)?$/u.test(owner)) {
      // Preserve the shared ring and keep the unconnected proximal ends
      // outside the coverage region even when the knees bend.
      const phase: number = coordinates[i + 2]!;
      const station: number = coordinates[i + 1]! / 1000;
      const kneeSide: number = 0.8 - Math.hypot(0.03, 0.05, 0.03);
      positions[i] = 0.035 * Math.cos(phase);
      positions[i + 1] = owner.startsWith("band.")
        ? 0.8 - station
        : kneeSide - (kneeSide - 0.075) * station / Math.hypot(0.01, 0.805, 0.025);
      positions[i + 2] = side * (0.19 + 0.035 * Math.sin(phase));
    }
  }
  const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkin(mesh, createHumanSkinTubeFrames(), {
    ...createHumanSkinTubeFace(),
    contact: false,
  });
  // A single sleeve below the waist has no anatomical split. Bind it to
  // the pelvis instead of pulling its two sides around the femoral heads.
  // The thigh sleeves retain their separate, moving leg bindings.
  const { skin } = prepared.bodyMesh;
  if (!skin) throw new Error("The garment tube needs a skin.");
  const hips: number = skin.joints.indexOf("hips");
  if (hips < 0) throw new Error("Missing pelvis joint.");
  const stride: number = skin.influences ?? 4;
  for (let i: number = 0; i < prepared.coordinates.length; i += 3) {
    if (prepared.owners[prepared.coordinates[i]!] !== "trunk" ||
        prepared.bodyMesh.positions[i + 1]! > 1) continue;
    const start: number = i / 3 * stride;
    skin.boneIndices.fill(hips, start, start + stride);
    skin.weights.fill(0, start, start + stride);
    skin.weights[start] = 1;
  }
  return prepared;
}
