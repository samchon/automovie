import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import { weighHumanFaceSkin } from "../skin-relief/weighHumanFaceSkin";
import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";
import type { IHumanSkinSites } from "./IHumanSkinSites";

/**
 * Weigh which skin may hold a mark and which is the face.
 *
 * No mark centres on the oral lining, the vermilion, a palm or a sole.
 *
 * @param skin The prepared rest generation.
 * @param regions Its lining, vermilion and glabrous skin.
 * @param face Its facial landmarks, or null without a face.
 */
export function weighHumanSkinSites(
  skin: Pick<IHumanSkinAppearanceSkin, "bodyMesh">,
  regions: IHumanSkinRegions,
  face: IHumanFaceLandmarks | null,
): IHumanSkinSites {
  const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
    skin.bodyMesh,
  );
  const positions: ArrayLike<number> = buffers?.positions ??
    skin.bodyMesh.positions;
  const normals: ArrayLike<number> | null = buffers?.normals ??
    skin.bodyMesh.normals;
  if (normals === null)
    throw new Error("Skin marks need a surface with normals.");
  const count: number = positions.length / 3;
  const bare: Float32Array = new Float32Array(count).fill(1);
  for (const { vertices, weights } of [regions.lip, regions.palm])
    for (let i: number = 0; i < vertices.length; ++i)
      bare[vertices[i]!] = bare[vertices[i]!]! * (1 - weights[i]!);
  for (let i: number = 0; i < regions.lining.length; ++i)
    bare[regions.lining[i]!] = 0;
  const facial: Float32Array = new Float32Array(count);
  if (face !== null)
    for (let v: number = 0; v < count; ++v)
      if (bare[v]! > 0)
        facial[v] = weighHumanFaceSkin(face, 1000 * positions[3 * v + 1]!, normals[3 * v]!);
  return { bare, face: facial };
}
