import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import { packHumanSkinSlotWeights } from "../skin-rig/packHumanSkinSlotWeights";
import type { IHumanLidRig } from "./IHumanLidRig";
import { conformHumanLid } from "./conformHumanLid";
import { extendHumanLidShares } from "./extendHumanLidShares";
import { prepareHumanLidSurface } from "./prepareHumanLidSurface";
import { selectHumanLidTriangles } from "./selectHumanLidTriangles";

/**
 * Hold the lids to the head and give each eye's lid helpers their shares of it.
 *
 * The eyeball follows the head alone. A share of the neck in the skin over it would press
 * that skin into the globe as the neck turns, so each row passes from its own joints to the
 * head alone, as far as it belongs to a lid or rests on the globe. Both fade out over the
 * face and leave no step. The weight of the head is then divided between it and that eye's lids by the lid
 * rig's shares. The row is cut to its slots as every row of the skin is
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
      prepareHumanLidSurface(side, mesh, triangles);
    if (surface !== undefined) side.surface = surface;
  }
  extendHumanLidShares(rig, mesh, triangles);
  const head: number = palette.indexOf("head");
  const index: Map<string, number> = new Map(
    palette.map((j: string, i: number): [string, number] => [j, i]),
  );
  const stride: 4 | 8 =
    3 * boneIndices.length === 8 * mesh.positions.length ? 8 : 4;
  const accumulated: Float64Array = new Float64Array(palette.length);
  const used: Int32Array = new Int32Array(palette.length);
  const largest: Float64Array = new Float64Array(stride + 1);
  const slots: Int32Array = new Int32Array(palette.length);
  const shares: Float64Array = new Float64Array(palette.length);
  for (const side of rig.sides)
    for (const [i, v] of side.vertices.entries()) {
      // A canthus has no share of a lid and still lies on the globe.
      const cover: number = Math.max(
        rig.influence.get(v) ?? 0,
        conformHumanLid(side.gaps[i]!),
      );
      const u: number = rig.upper[v]!;
      const l: number = rig.lower[v]!;
      if (cover <= 0 && u <= 0 && l <= 0) continue;
      const row: Map<number, number> = new Map();
      let whole: number = 0;
      for (let k: number = stride * v; k < stride * (v + 1); ++k)
        if (weights[k]! > 0) {
          row.set(
            boneIndices[k]!,
            (row.get(boneIndices[k]!) ?? 0) + weights[k]!,
          );
          whole += weights[k]!;
        }
      for (const [slot, weight] of row) row.set(slot, (1 - cover) * weight);
      const total: number = (row.get(head) ?? 0) + cover * whole;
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
        accumulated,
        used,
        listed,
        stride,
        largest,
        slots,
        shares,
        boneIndices,
        weights,
        stride * v,
      );
    }
}
