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
    if (triangles.length > 0) {
      const own: ReadonlySet<number> = new Set(side.vertices);
      const support: Set<number> = new Set(side.vertices);
      for (let t: number = 0; t < triangles.length; t += 3) {
        const a: number = triangles[t]!;
        const b: number = triangles[t + 1]!;
        const c: number = triangles[t + 2]!;
        if (own.has(a) || own.has(b) || own.has(c)) {
          support.add(a);
          support.add(b);
          support.add(c);
        }
      }
      side.support = support;
    }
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
  const seen: Uint32Array = new Uint32Array(palette.length);
  const largest: Float64Array = new Float64Array(stride + 1);
  const slots: Int32Array = new Int32Array(palette.length);
  const shares: Float64Array = new Float64Array(palette.length);
  let stamp: number = 0;
  for (const side of rig.sides) {
    const upperSlot: number = index.get(side.upper)!;
    const lowerSlot: number = index.get(side.lower)!;
    const verts: readonly number[] = side.vertices;
    const gaps: Float64Array = side.gaps;
    for (let i: number = 0; i < verts.length; ++i) {
      const v: number = verts[i]!;
      // A canthus has no share of a lid and still lies on the globe.
      const cover: number = Math.max(
        rig.influence.get(v) ?? 0,
        conformHumanLid(gaps[i]!),
      );
      const u: number = rig.upper[v]!;
      const l: number = rig.lower[v]!;
      if (cover <= 0 && u <= 0 && l <= 0) continue;
      if (stamp === 0xffffffff) {
        seen.fill(0);
        stamp = 0;
      }
      ++stamp;
      let listed: number = 0;
      let whole: number = 0;
      const base: number = stride * v;
      for (let k: number = base; k < base + stride; ++k) {
        const w: number = weights[k]!;
        if (w > 0) {
          const slot: number = boneIndices[k]!;
          if (seen[slot] !== stamp) {
            seen[slot] = stamp;
            used[listed++] = slot;
            accumulated[slot] = w;
          } else {
            accumulated[slot]! += w;
          }
          whole += w;
        }
      }
      const keep: number = 1 - cover;
      for (let j: number = 0; j < listed; ++j)
        accumulated[used[j]!]! *= keep;
      const total: number =
        (seen[head] === stamp ? accumulated[head]! : 0) + cover * whole;
      if (total <= 0) {
        for (let j: number = 0; j < listed; ++j) accumulated[used[j]!] = 0;
        continue;
      }
      const setSlot = (slot: number, value: number): void => {
        if (seen[slot] !== stamp) {
          seen[slot] = stamp;
          used[listed++] = slot;
        }
        accumulated[slot] = value;
      };
      setSlot(head, total * (1 - u - l));
      setSlot(upperSlot, total * u);
      setSlot(lowerSlot, total * l);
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
        base,
      );
    }
  }
}
