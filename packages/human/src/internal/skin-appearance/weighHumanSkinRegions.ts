import { locateHumanFaceLandmarks } from "../skin-relief/locateHumanFaceLandmarks";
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
  parts: IHumanSkinRegions = prepareHumanSkinRegions(skin),
): {
  readonly parts: IHumanSkinRegions;
  readonly weights: readonly Float32Array[];
  readonly missing: readonly string[];
} {
  const { stomion, width, upper, lower, subnasale, menton }: typeof skin.mouth = skin.mouth;
  const surface: IHumanSkinSurface = {
    skin,
    positions: skin.bodyMesh.positions,
    normals: skin.bodyMesh.normals,
    indices: skin.bodyMesh.indices!,
    parts,
    face: stomion === undefined || width === undefined || subnasale === undefined || menton === undefined
      ? null
      : locateHumanFaceLandmarks({
          ...skin,
          mouth: { stomion, width, upper, lower, subnasale, menton },
        }),
    seed,
  };
  const count: number = surface.positions.length / 3;
  const missing: string[] = [];
  const own: readonly Float32Array[] = table.map(
    (region: IHumanSkinRegion): Float32Array => {
      const weights: Float32Array | null = region.weigh(surface);
      if (weights !== null) return weights;
      missing.push(region.name);
      return new Float32Array(count);
    },
  );
  const groups: Map<number, number[]> = new Map();
  table.forEach(({ layer }: IHumanSkinRegion, index: number): void => {
    const group: number[] | undefined = groups.get(layer);
    if (group) group.push(index);
    else groups.set(layer, [index]);
  });
  const layers: number[][] = [...groups.keys()].sort((a, b) => b - a).map(
    (layer) => groups.get(layer)!,
  );
  const weights: readonly Float32Array[] = own.map(
    (): Float32Array => new Float32Array(count),
  );
  for (let v: number = 0; v < count; ++v) {
    let bare: number = 1;
    for (const layer of layers) {
      let hidden: number = 0;
      for (const r of layer) {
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
