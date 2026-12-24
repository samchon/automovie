import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { prepareHumanSkin } from "../../skin-rig/prepareHumanSkin";
import { createHumanSkinTubeFace } from "./createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "./createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "./createHumanSkinTubeMesh";

/**
 * Height, half breadth and half depth of the trunk, whose ends nearly close. As on the
 * average woman it takes in the tops of the legs at the full width of the hips, and does
 * not narrow between the chest and the shoulders. Stretch cloth would span a groove there.
 */
const TRUNK: readonly (readonly [number, number, number])[] = [
  [0.79, 0.04, 0.02], [0.8, 0.16, 0.09], [0.85, 0.158, 0.095], [0.9, 0.15, 0.095], [1.08, 0.115, 0.075],
  [1.22, 0.155, 0.115], [1.31, 0.165, 0.085], [1.36, 0.19, 0.08], [1.42, 0.06, 0.055], [1.47, 0.05, 0.05],
  [1.55, 0.07, 0.07], [1.63, 0.06, 0.06], [1.64, 0.01, 0.01],
];

/** Top and foot of a leg with its radius and its distance from the midline there. */
const LEG = { top: [0.81, 0.07, 0.085], foot: [0.075, 0.035, 0.125] } as const;

/**
 * Give the tube rig a surface that garments can be measured on and worn by: a
 * trunk with a seat, a waist, a chest, shoulders and a neck, and legs that stand
 * apart below it. The ordinary trunk is one straight open tube that ends inside
 * the pelvic region and crosses both leg tubes.
 */
export function prepareHumanGarmentTube(): IAutoMovieHumanPreparedSkin {
  const mesh: ReturnType<typeof createHumanSkinTubeMesh> = createHumanSkinTubeMesh();
  const { positions, coordinates, owners } = mesh;
  for (let i: number = 0; i < positions.length; i += 3) {
    const owner: string = owners[coordinates[i]!]!;
    const y: number = positions[i + 1]!;
    const side: number = owner.endsWith(".mirror") ? -1 : 1;
    if (owner === "trunk") {
      const level: number = 1.64 - (1.64 - y) * (1.64 - TRUNK[0]![0]) / (1.64 - 0.86);
      const above: number = Math.max(1, TRUNK.findIndex(([height]) => height >= level));
      const [low, high] = [TRUNK[above - 1]!, TRUNK[above]!];
      const share: number = (level - low[0]) / (high[0] - low[0]);
      const radius: number = Math.hypot(positions[i]!, positions[i + 2]!);
      positions[i]! *= (low[2] + share * (high[2] - low[2])) / radius;
      positions[i + 1] = level;
      positions[i + 2]! *= (low[1] + share * (high[1] - low[1])) / radius;
    } else if (/^(?:root\.)?arm(?:\.mirror)?$/u.test(owner)) {
      // The synthetic sleeves end at the armpit. Only the common shoulder
      // section continues over both arm joints, as on the measured torso.
      if (y > 1.22) positions[i + 1] = 1.22 + (y - 1.22) * (1.31 - 1.22) / (1.41 - 1.22);
      // Carry the arm root laterally clear of the trunk. Taper the
      // displacement to zero at the elbow while preserving seam copies.
      const distance = owner.startsWith("root.") ? 0 : coordinates[i + 1]! / 1000;
      positions[i + 2]! += side * (0.19 - 0.1) * Math.max(0, 1 - distance / Math.hypot(0.24, 0.14));
    } else if (/^(?:band\.)?leg(?:\.mirror)?$/u.test(owner)) {
      // Preserve the ring that both parts share.
      const phase: number = coordinates[i + 2]!;
      const station: number = coordinates[i + 1]! / 1000;
      const { top, foot } = LEG;
      const shared: number = top[0] - Math.hypot(0.03, 0.05, 0.03);
      const level: number = owner.startsWith("band.")
        ? top[0] - station
        : shared - (shared - foot[0]) * station / Math.hypot(0.01, 0.805, 0.025);
      const share: number = (top[0] - level) / (top[0] - foot[0]);
      const radius: number = top[1] + share * (foot[1] - top[1]);
      positions[i] = radius * Math.cos(phase);
      positions[i + 1] = level;
      positions[i + 2] = side * (top[2] + share * (foot[2] - top[2]) + radius * Math.sin(phase));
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
  // The roots of the limbs have charts of their own here, and belong to the envelope of the trunk.
  const names: string[] = prepared.owners as string[];
  names.forEach((name, owner): void => {
    const [, part, mirror] = /^(?:band\.)?(leg|root\.arm)(\.mirror)?$/u.exec(name) ?? [];
    if (part) names[owner] = part === "leg" ? `leg.${mirror ? "left" : "right"}` : "trunk";
  });
  return prepared;
}
