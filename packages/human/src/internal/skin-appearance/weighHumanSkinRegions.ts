import { locateHumanFaceLandmarks } from "../skin-relief/locateHumanFaceLandmarks";
import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinRegion } from "./IHumanSkinRegion";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";
import type { IHumanSkinSurface } from "./IHumanSkinSurface";
import { prepareHumanSkinRegions } from "./prepareHumanSkinRegions";

/**
 * Weigh every region of a table at every vertex of one rest skin.
 *
 * What hides covers all lower layers: a weight is multiplied by what the regions of each
 * higher layer leave bare. Regions of one layer blend beside each other. Under an image that
 * draws a region, its weight goes to the region that the image lies over.
 *
 * @param imaged Whether an image over the skin draws the regions that name one.
 * @returns The parts of the skin, the weights in the order of the table, and the names of the
 *   regions that this skin has no landmarks for, which weigh nothing.
 */
export function weighHumanSkinRegions(
  skin: IHumanSkinAppearanceSkin,
  table: readonly IHumanSkinRegion[],
  seed: number,
  imaged: boolean,
): {
  readonly parts: IHumanSkinRegions;
  readonly weights: readonly Float32Array[];
  readonly missing: readonly string[];
} {
  const parts: IHumanSkinRegions = prepareHumanSkinRegions(skin);
  const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
    skin.bodyMesh,
  );
  const { stomion, width, upper, lower, subnasale, menton }: typeof skin.mouth = skin.mouth;
  const surface: IHumanSkinSurface = {
    skin,
    positions: buffers?.positions ?? skin.bodyMesh.positions,
    normals: buffers?.normals ?? skin.bodyMesh.normals,
    indices: buffers?.indices ?? skin.bodyMesh.indices!,
    parts,
    face: stomion === undefined || width === undefined || subnasale === undefined || menton === undefined
      ? null
      : locateHumanFaceLandmarks({ ...skin, mouth: { stomion, width, upper, lower, subnasale, menton } }),
    seed,
  };
  const count: number = surface.positions.length / 3;
  const missing: string[] = [];
  const own: readonly Float32Array[] = table.map((region: IHumanSkinRegion): Float32Array => {
    const weights: Float32Array | null = region.weigh(surface);
    if (weights !== null) return weights;
    missing.push(region.name);
    return new Float32Array(count);
  });
  const layers: readonly number[] = [...new Set(table.map(({ layer }: IHumanSkinRegion): number => layer))].sort(
    (a: number, b: number): number => b - a,
  );
  const weights: readonly Float32Array[] = own.map(
    (values: Float32Array): Float32Array => values.slice(),
  );
  for (let v: number = 0; v < count; ++v) {
    let bare: number = 1;
    for (const layer of layers) {
      let hidden: number = 0;
      for (let r: number = 0; r < table.length; ++r) {
        if (table[r]!.layer !== layer) continue;
        weights[r]![v] = own[r]![v]! * bare;
        if (table[r]!.hides) hidden += own[r]![v]!;
      }
      bare *= 1 - hidden;
    }
  }
  if (imaged)
    for (let r: number = 0; r < table.length; ++r) {
      const under: string | null | undefined = table[r]!.imaged;
      if (under === undefined) continue;
      const shown: Float32Array | undefined = weights[table.findIndex(
        ({ name }: IHumanSkinRegion): boolean => name === under,
      )];
      for (let v: number = 0; shown !== undefined && v < count; ++v)
        shown[v] = shown[v]! + weights[r]![v]!;
      weights[r]!.fill(0);
    }
  return { parts, weights, missing };
}
