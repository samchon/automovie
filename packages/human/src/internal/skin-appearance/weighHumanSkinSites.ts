import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import { weighHumanFaceSkin } from "../skin-relief/weighHumanFaceSkin";
import { HUMAN_SKIN_REGIONS } from "./HUMAN_SKIN_REGIONS";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinRegion } from "./IHumanSkinRegion";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";
import type { IHumanSkinSites } from "./IHumanSkinSites";

/**
 * Weigh which skin may hold a mark and which is the face.
 *
 * No mark centres on the oral lining or in a region that is clear of marks, such as the lips,
 * a palm, a sole or a nail.
 *
 * @param skin The prepared rest generation.
 * @param parts Its lining and the parts that its regions read.
 * @param face Its facial landmarks, or null without a face.
 * @param table Every region of the skin.
 */
export function weighHumanSkinSites(
  skin: IHumanSkinAppearanceSkin,
  parts: IHumanSkinRegions,
  face: IHumanFaceLandmarks | null,
  table: readonly IHumanSkinRegion[] = HUMAN_SKIN_REGIONS,
): IHumanSkinSites {
  const positions: ArrayLike<number> = skin.bodyMesh.positions;
  const normals: ArrayLike<number> | null = skin.bodyMesh.normals;
  if (normals === null)
    throw new Error("Skin marks need a surface with normals.");
  const count: number = positions.length / 3;
  const bare: Float32Array = new Float32Array(count).fill(1);
  for (const { clear, weigh } of table) {
    if (clear !== true) continue;
    const weights: Float32Array | null = weigh({
      skin,
      positions,
      normals,
      indices: skin.bodyMesh.indices!,
      parts,
      face,
      seed: 0,
    });
    for (let v: number = 0; weights !== null && v < count; ++v)
      bare[v] = Math.max(0, bare[v]! - weights[v]!);
  }
  for (let i: number = 0; i < parts.lining.length; ++i)
    bare[parts.lining[i]!] = 0;
  const facial: Float32Array = new Float32Array(count);
  if (face !== null)
    for (let v: number = 0; v < count; ++v)
      if (bare[v]! > 0)
        facial[v] =
          weighHumanFaceSkin(face, 1000 * positions[3 * v + 1]!, normals[3 * v]!);
  return { bare, face: facial };
}
