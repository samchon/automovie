import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanLipWeight } from "./IHumanLipWeight";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinMask } from "./IHumanSkinMask";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";
import { placeHumanNails } from "./placeHumanNails";
import { prepareHumanLipWeight } from "./prepareHumanLipWeight";
import { weighHumanGlabrousSkin } from "./weighHumanGlabrousSkin";
import { weighHumanNailBed } from "./weighHumanNailBed";

/**
 * Locate the oral lining, the vermilion, the glabrous skin and the nails once on one
 * immutable rest generation.
 *
 * The lining is read from its surface owners, `prepareHumanLipWeight` tells the vermilion
 * and `weighHumanGlabrousSkin` the palms and soles. An absent part is left empty.
 */
export function prepareHumanSkinRegions(
  skin: IHumanSkinAppearanceSkin,
): IHumanSkinRegions {
  const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
    skin.bodyMesh,
  );
  const positions: ArrayLike<number> = buffers?.positions ??
    skin.bodyMesh.positions;
  const indices: ArrayLike<number> | null = buffers?.indices ??
    skin.bodyMesh.indices;
  const normals: ArrayLike<number> | null = buffers?.normals ??
    skin.bodyMesh.normals;
  if (!indices || indices.length % 3 !== 0 || positions.length % 3 !== 0 ||
      skin.coordinates.length !== positions.length)
    throw new Error("Skin appearance needs an indexed skin with aligned charts.");
  const count: number = positions.length / 3;
  const inLining: Uint8Array = Uint8Array.from(
    skin.owners,
    (name: string): number => Number(HUMAN_MOUTH_LINING_OWNERS.has(name)),
  );
  const lining: number[] = [];
  for (let v: number = 0; v < count; ++v)
    if (inLining[skin.coordinates[3 * v]!] === 1) lining.push(v);
  const vermilion: IHumanLipWeight | null = prepareHumanLipWeight(
    skin,
    positions,
    indices,
    inLining,
  );
  return {
    lining: Uint32Array.from(lining),
    vermilion,
    lip: vermilion === null ? mask([], []) : weighLip(positions, vermilion, (
      v: number,
    ): number =>
      vermilion.owners[skin.coordinates[3 * v]!]!),
    wet: vermilion === null ? mask([], []) : weighLip(positions, vermilion, (
      v: number,
    ): number => vermilion.wet[v]!),
    palm: weighHumanGlabrousSkin(skin, positions, normals, count),
    ...nails(skin, positions, normals, indices),
  };
}

/** Bed and free edge of every nail, whose stations rise from its root to its edge. */
function nails(
  skin: IHumanSkinAppearanceSkin,
  positions: ArrayLike<number>,
  normals: ArrayLike<number> | null,
  indices: ArrayLike<number>,
): Pick<IHumanSkinRegions, "edge" | "nail" | "nailPlaces" | "nailSides" | "nailRoots"> {
  const plate: Uint8Array = Uint8Array.from(
    skin.owners,
    (name: string): number => Number(name.endsWith(".nail")),
  );
  const nail: [number[], number[]] = [[], []];
  const edge: [number[], number[]] = [[], []];
  const { places, sides, roots }: ReturnType<typeof placeHumanNails> =
    placeHumanNails(positions, normals, indices, skin.coordinates, plate);
  for (let v: number = 0; v < places.length; ++v) {
    if (plate[skin.coordinates[3 * v]!] !== 1) continue;
    const bed: number = weighHumanNailBed(places[v]!, sides[v]!);
    nail[0].push(v);
    nail[1].push(bed);
    edge[0].push(v);
    edge[1].push(1 - bed);
  }
  return {
    nail: mask(...nail),
    edge: mask(...edge),
    nailPlaces: places,
    nailSides: sides,
    nailRoots: roots,
  };
}

function mask(vertices: number[], weights: number[]): IHumanSkinMask {
  return {
    vertices: Uint32Array.from(vertices),
    weights: Float32Array.from(weights),
  };
}

/** The vermilion's share at every vertex that holds a part of it. */
function weighLip(
  positions: ArrayLike<number>,
  { weigh }: IHumanLipWeight,
  held: (vertex: number) => number,
): IHumanSkinMask {
  const vertices: number[] = [];
  const weights: number[] = [];
  for (let v3: number = 0; v3 < positions.length; v3 += 3) {
    const part: number = held(v3 / 3);
    if (part === 0) continue;
    const weight: number = part *
      weigh(positions[v3]!, positions[v3 + 1]!, positions[v3 + 2]!);
    if (weight === 0) continue;
    vertices.push(v3 / 3);
    weights.push(weight);
  }
  return mask(vertices, weights);
}
