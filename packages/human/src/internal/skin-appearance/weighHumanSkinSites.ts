import type { IAutoMovieMeshSkin } from "@automovie/interface";

import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import { weighHumanFaceSkin } from "../skin-relief/weighHumanFaceSkin";
import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";
import type { IHumanSkinSites } from "./IHumanSkinSites";

/**
 * Weigh where each kind of mark may lie on one rest skin.
 *
 * No mark centres on the oral lining, the vermilion, a palm or a sole. Moles
 * take all other skin equally.
 *
 * Freckles take their full density on the sites the freckle contract names: the
 * face, the shoulders and the upper chest and back. Elsewhere they take the
 * share of an open isotropic sky a surface sees, `(1 + n) / 2` for an upward
 * normal component `n` (Liu and Jordan 1960, Solar Energy 4(3):1-19). Unverified:
 * no study of freckle counts by body site was found, and clothing is not read.
 *
 * Inflamed spots take the face fully. The upper back and chest take the share of
 * 965 acne patients affected there over those affected on the face, 61 and 45
 * over 92 percent (J Drugs Dermatol 2008;7(6):551-556). Unverified: the share of
 * people stands in for the density of spots.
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
  const lip: Float32Array = new Float32Array(count);
  const lipVertices: Uint32Array = regions.lip.vertices;
  const lipWeights: Float32Array = regions.lip.weights;
  for (let i: number = 0; i < lipVertices.length; ++i) {
    const v: number = lipVertices[i]!;
    const w: number = lipWeights[i]!;
    lip[v] = w;
    bare[v] = bare[v]! * (1 - w);
  }
  const palmVertices: Uint32Array = regions.palm.vertices;
  const palmWeights: Float32Array = regions.palm.weights;
  for (let i: number = 0; i < palmVertices.length; ++i) {
    const v: number = palmVertices[i]!;
    bare[v] = bare[v]! * (1 - palmWeights[i]!);
  }
  for (let i: number = 0; i < regions.lining.length; ++i)
    bare[regions.lining[i]!] = 0;

  const binding: IAutoMovieMeshSkin | null = skin.bodyMesh.skin;
  const influences: number = binding?.influences ?? 4;
  const boneIndices: ArrayLike<number> | undefined = binding?.boneIndices;
  const boneWeights: ArrayLike<number> | undefined = binding?.weights;
  // One for the upper chest, two for a shoulder.
  const groups: Int8Array = Int8Array.from(
    binding?.joints ?? [],
    (joint: string): number =>
      joint === "upperChest"
        ? 1
        : joint === "leftShoulder" || joint === "rightShoulder"
          ? 2
          : 0,
  );
  const sites: IHumanSkinSites = {
    freckle: new Float32Array(count),
    mole: bare,
    acne: new Float32Array(count),
    lip,
    face: new Float32Array(count),
  };
  for (let v: number = 0; v < count; ++v) {
    const bareWeight: number = bare[v]!;
    if (bareWeight === 0 && lip[v] === 0) continue;
    let chest: number = 0;
    let shoulder: number = 0;
    if (boneIndices !== undefined && boneWeights !== undefined) {
      const start: number = influences * v;
      const end: number = start + influences;
      for (let s: number = start; s < end; ++s) {
        const group: number = groups[boneIndices[s]!]!;
        if (group === 1) chest += boneWeights[s]!;
        else if (group === 2) shoulder += boneWeights[s]!;
      }
    }
    const v3: number = 3 * v;
    const nx: number = normals[v3]!;
    const facial: number = face === null
      ? 0
      : weighHumanFaceSkin(face, 1000 * positions[v3 + 1]!, nx);
    sites.face[v] = facial;
    const named: number = Math.min(1, facial + chest + shoulder);
    sites.freckle[v] =
      bareWeight * (named + ((1 - named) * (1 + normals[v3 + 1]!)) / 2);
    sites.acne[v] = bareWeight *
      Math.min(1, facial + (chest * (nx < 0 ? BACK : CHEST)) / FACE);
  }
  return sites;
}

/** Percent of acne patients affected on the face, back and chest. */
const FACE: number = 92;
const BACK: number = 61;
const CHEST: number = 45;
