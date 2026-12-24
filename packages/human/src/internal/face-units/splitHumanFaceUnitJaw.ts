import type { AutoMovieSkinJoint } from "@automovie/interface";

import type { IHumanSkinWeightBinding } from "../skin-rig/IHumanSkinWeightBinding";
import { truncateAndNormalizeWeights } from "../skin-rig/truncateAndNormalizeWeights";
import type { IHumanFaceUnitsRegion } from "./IHumanFaceUnitsRegion";

/**
 * Split a prepared skin's face between the head and the jaw by MPFB2's
 * weights, carried from HM08 through the face's binding as MPFB2's
 * `ClothesService.interpolate_weights` carries a base mesh's weights to a
 * proxy.
 *
 * Each subdivided vertex takes its stencil's sum of HM08's weights of the
 * head bone's subtree and of the jaw bone's subtree, and each bound vertex the
 * sum of its samples' weighted by the binding. The jaw's share is their ratio:
 * the skin keeps its own weight of the two bones together, which the neck's
 * ramp sets, and divides it between them by that share. The binding keeps the
 * lips apart (`bindHumanFaceUnits`), so the upper lip takes the head's share
 * of HM08's upper lip and the lower lip the jaw's of its lower one. A vertex
 * whose samples no target moves stays unbound, where MPFB2 gives the jaw
 * nothing, and keeps the head. Seam copies take their bound copy's weights.
 *
 * Reference: MakeHuman community, MPFB2 d9648f3,
 * `src/mpfb/services/clothesservice.py` L465, `interpolate_weights` (GPL-3,
 * read as an algorithm only); `src/mpfb/data/rigs/standard/weights.default.json`
 * (CC0).
 *
 * @param region HM08's region bound to the face.
 * @param palette The skin's joints.
 * @param coincident The first coincident vertex of each skin vertex.
 * @param boneIndices Four palette indices per vertex, rewritten.
 * @param weights Four weights per vertex, rewritten.
 */
export function splitHumanFaceUnitJaw(
  region: IHumanFaceUnitsRegion,
  palette: readonly AutoMovieSkinJoint[],
  coincident: Int32Array,
  boneIndices: number[],
  weights: number[],
): void {
  const head: number = palette.indexOf("head");
  const jaw: number = palette.indexOf("jaw");
  const { units, subdivision, binding } = region;
  const { stencilStarts, stencilSources, stencilWeights } = subdivision;
  const subtree: Float64Array = new Float64Array(subdivision.vertexCount);
  const mandible: Float64Array = new Float64Array(subdivision.vertexCount);
  for (let v: number = 0; v < subdivision.vertexCount; ++v)
    for (let k: number = stencilStarts[v]!; k < stencilStarts[v + 1]!; ++k) {
      subtree[v]! += stencilWeights[k]! * units.head[stencilSources[k]!]!;
      mandible[v]! += stencilWeights[k]! * units.jaw[stencilSources[k]!]!;
    }

  const stride: number =
    coincident.length > 0 ? boneIndices.length / coincident.length : 4;
  let identityCoincident: boolean = true;
  for (let u: number = 0; u < coincident.length; ++u) {
    if (coincident[u] !== u) {
      identityCoincident = false;
      break;
    }
  }
  const splitOf: Int32Array | null = identityCoincident
    ? null
    : new Int32Array(coincident.length).fill(-1);
  const index: Map<AutoMovieSkinJoint, number> | null =
    stride === 4
      ? new Map(
          palette.map(
            (j: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [
              j,
              i,
            ],
          ),
        )
      : null;
  const slotBuf: Int32Array = new Int32Array(stride + 2);
  const weightBuf: Float64Array = new Float64Array(stride + 2);
  const bVertices: Int32Array = binding.vertices;
  const bStarts: Int32Array = binding.starts;
  const bSources: Int32Array = binding.sources;
  const bWeights: Float64Array = binding.weights;
  const bCount: number = bVertices.length;
  for (let n: number = 0; n < bCount; ++n) {
    const from: number = bStarts[n]!;
    const to: number = bStarts[n + 1]!;
    if (from === to) continue;
    const v: number = bVertices[n]!;
    let h: number = 0;
    let j: number = 0;
    for (let k: number = from; k < to; ++k) {
      const bw: number = bWeights[k]!;
      const src: number = bSources[k]!;
      h += bw * subtree[src]!;
      j += bw * mandible[src]!;
    }
    const share: number = h > 0 ? Math.min(1, Math.max(0, j / h)) : 0;
    const vOff: number = stride * v;
    if (stride === 4) {
      const pairs: [AutoMovieSkinJoint, number][] = [];
      let total: number = 0;
      for (let s: number = 0; s < 4; ++s) {
        const w: number = weights[vOff + s]!;
        if (w <= 0) continue;
        const b: number = boneIndices[vOff + s]!;
        if (b === head || b === jaw) total += w;
        else pairs.push([palette[b]!, w]);
      }
      if (total <= 0) continue;
      pairs.push(["head", total * (1 - share)], ["jaw", total * share]);
      const shared: IHumanSkinWeightBinding =
        truncateAndNormalizeWeights(pairs, "head");
      for (let s: number = 0; s < 4; ++s) {
        boneIndices[vOff + s] = index!.get(shared.joints[s]!)!;
        weights[vOff + s] = shared.weights[s]!;
      }
    } else {
      let total: number = 0;
      let pairCount: number = 0;
      for (let s: number = 0; s < stride; ++s) {
        const w: number = weights[vOff + s]!;
        if (w <= 0) continue;
        const b: number = boneIndices[vOff + s]!;
        if (b === head || b === jaw) total += w;
        else {
          slotBuf[pairCount] = b;
          weightBuf[pairCount] = w;
          ++pairCount;
        }
      }
      if (total <= 0) continue;
      const headW: number = total * (1 - share);
      if (headW > 0) {
        slotBuf[pairCount] = head;
        weightBuf[pairCount] = headW;
        ++pairCount;
      }
      const jawW: number = total * share;
      if (jawW > 0) {
        slotBuf[pairCount] = jaw;
        weightBuf[pairCount] = jawW;
        ++pairCount;
      }
      // Stable descending sort matching Array.prototype.sort((a, b) => b[1] - a[1]).
      for (let i: number = 1; i < pairCount; ++i) {
        const sb: number = slotBuf[i]!;
        const wb: number = weightBuf[i]!;
        let p: number = i - 1;
        while (p >= 0 && weightBuf[p]! < wb) {
          slotBuf[p + 1] = slotBuf[p]!;
          weightBuf[p + 1] = weightBuf[p]!;
          --p;
        }
        slotBuf[p + 1] = sb;
        weightBuf[p + 1] = wb;
      }
      const kept: number = pairCount < stride ? pairCount : stride;
      let sum: number = 0;
      for (let s: number = 0; s < kept; ++s) sum += weightBuf[s]!;
      const primary: number = kept > 0 ? slotBuf[0]! : head;
      for (let s: number = 0; s < stride; ++s) {
        if (s < kept) {
          boneIndices[vOff + s] = slotBuf[s]!;
          weights[vOff + s] = sum > 0 ? weightBuf[s]! / sum : 0;
        } else {
          boneIndices[vOff + s] = primary;
          weights[vOff + s] = 0;
        }
      }
    }
    if (splitOf !== null) {
      const c: number = coincident[v]!;
      if (splitOf[c] === -1) splitOf[c] = v;
    }
  }

  // Seam copies of a split vertex take its weights.
  if (splitOf !== null) {
    for (let u: number = 0; u < coincident.length; ++u) {
      const v: number = splitOf[coincident[u]!]!;
      if (v === -1 || v === u) continue;
      const uOff: number = stride * u;
      const vOff: number = stride * v;
      for (let s: number = 0; s < stride; ++s) {
        boneIndices[uOff + s] = boneIndices[vOff + s]!;
        weights[uOff + s] = weights[vOff + s]!;
      }
    }
  }
}
