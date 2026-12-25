import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import { packHumanSkinSlotWeights } from "../skin-rig/packHumanSkinSlotWeights";
import type { IHumanLidRig } from "./IHumanLidRig";
import { extendHumanLidShares } from "./extendHumanLidShares";
import { prepareHumanLidSurface } from "./prepareHumanLidSurface";
import { selectHumanLidTriangles } from "./selectHumanLidTriangles";

/**
 * Give each eye's lid helpers their shares of the skin's head weight.
 *
 * A vertex near an eye keeps its weight of the head and divides it between
 * the head and that eye's lids by the lid rig's shares; its other joints keep
 * theirs. The row is cut to its slots as every row of the skin is
 * (`packHumanSkinSlotWeights`).
 *
 * @param rig The lids' rig and shares.
 * @param palette The skin's joints, holding the lid helpers.
 * @param boneIndices Four or eight palette indices per vertex, rewritten.
 * @param weights One weight per palette index, rewritten.
 * @param mesh Skin triangulation and material owners.
 */
export function weighHumanLids(
  rig: IHumanLidRig,
  palette: readonly string[],
  boneIndices: number[],
  weights: number[],
  mesh: Pick<
    IAutoMovieConstructionRealization.IMesh,
    "positions" | "indices" | "coordinates" | "owners"
  >,
): void {
  const triangles: readonly number[] = selectHumanLidTriangles(
    rig.sides,
    mesh.indices,
  );
  for (const side of rig.sides) {
    const surface: IHumanLidRig.ISide["surface"] =
      prepareHumanLidSurface(
        side,
        mesh,
        triangles,
      );
    if (surface !== undefined) side.surface = surface;
  }
  extendHumanLidShares(rig, mesh, triangles);
  const head: number = palette.indexOf("head");
  const index: Map<string, number> = new Map(
    palette.map(
      (j: string, i: number): [string, number] => [j, i],
    ),
  );
  const stride: 4 | 8 =
    3 * boneIndices.length === 8 * mesh.positions.length ? 8 : 4;
  const accumulated: Float64Array = new Float64Array(palette.length);
  const used: Int32Array = new Int32Array(palette.length);
  const largest: Float64Array = new Float64Array(stride + 1);
  const slots: Int32Array = new Int32Array(palette.length);
  const shares: Float64Array = new Float64Array(palette.length);
  for (const side of rig.sides)
    for (const v of side.vertices) {
      const u: number = rig.upper[v]!;
      const l: number = rig.lower[v]!;
      if (u <= 0 && l <= 0) continue;
      const row: Map<number, number> = new Map();
      for (let k: number = stride * v; k < stride * (v + 1); ++k)
        if (weights[k]! > 0)
          row.set(boneIndices[k]!, (row.get(boneIndices[k]!) ?? 0) + weights[k]!);
      const total: number = row.get(head) ?? 0;
      if (total <= 0) continue;
      row.set(head, total * (1 - u - l));
      row.set(index.get(side.upper)!, total * u);
      row.set(index.get(side.lower)!, total * l);
      let listed: number = 0;
      for (const [slot, weight] of row) {
        accumulated[slot] = weight;
        used[listed++] = slot;
      }
      packHumanSkinSlotWeights(
        accumulated, used, listed, stride, largest, slots, shares,
        boneIndices, weights, stride * v,
      );
    }
}
