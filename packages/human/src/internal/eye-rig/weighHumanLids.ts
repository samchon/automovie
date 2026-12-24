import type {
  AutoMovieSkinJoint,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanSkinWeightBinding,
} from "@automovie/interface";

import type { IHumanHarmonicProfile } from "../skin-rig/IHumanHarmonicProfile";
import type { IPrepareHumanSkinOptions } from "../skin-rig/IPrepareHumanSkinOptions";
import { truncateAndNormalizeWeights } from "../skin-rig/truncateAndNormalizeWeights";
import type { IHumanLidRig } from "./IHumanLidRig";
import { extendHumanLidShares } from "./extendHumanLidShares";
import { prepareHumanLidSurface } from "./prepareHumanLidSurface";
import { selectHumanLidTriangles } from "./selectHumanLidTriangles";

/**
 * Give each eye's lid helpers their shares of the skin's head weight.
 *
 * A vertex near an eye keeps its weight of the head and divides it between
 * the head and that eye's lids by the lid rig's shares, as MPFB2 divides the
 * head's subtree between `head` and `orbicularis03`/`orbicularis04`; its other
 * joints keep theirs. Coincident vertices take equal shares, the rig reading
 * them from equal positions and carried weights.
 *
 * @param rig The lids' rig and shares.
 * @param palette The skin's joints, holding the lid helpers.
 * @param boneIndices Four or eight palette indices per vertex, rewritten.
 * @param weights One weight per palette index, rewritten.
 * @param mesh Skin triangulation and material owners.
 * @param coincident First vertex at each weld position.
 */
export function weighHumanLids(
  rig: IHumanLidRig,
  palette: readonly AutoMovieSkinJoint[],
  boneIndices: number[],
  weights: number[],
  mesh: Pick<
    IAutoMovieConstructionRealization.IMesh,
    "positions" | "indices" | "coordinates" | "owners"
  >,
  coincident: Int32Array,
  harmonicProfile?: IHumanHarmonicProfile,
  stations?: IPrepareHumanSkinOptions["lidMargins"],
): void {
  const triangles: readonly number[] = selectHumanLidTriangles(
    rig.sides,
    mesh.indices,
    coincident,
  );
  // The influence map still contains exactly the strip and its two rims.
  for (const side of rig.sides) {
    const surface: IHumanLidRig.ISide["surface"] =
      prepareHumanLidSurface(
        side,
        mesh,
        rig.influence,
        coincident,
        harmonicProfile,
        triangles,
        stations,
      );
    if (surface !== undefined) side.surface = surface;
  }
  extendHumanLidShares(rig, mesh, coincident, harmonicProfile, triangles);
  const head: number = palette.indexOf("head");
  const index: Map<AutoMovieSkinJoint, number> = new Map(
    palette.map(
      (j: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [j, i],
    ),
  );
  const stride: number =
    coincident.length > 0 ? boneIndices.length / coincident.length : 4;
  for (const side of rig.sides)
    for (const v of side.vertices) {
      const u: number = rig.upper[v]!;
      const l: number = rig.lower[v]!;
      if (u <= 0 && l <= 0) continue;
      const pairs: [AutoMovieSkinJoint, number][] = [];
      let total: number = 0;
      for (let s: number = 0; s < stride; ++s) {
        const w: number = weights[stride * v + s]!;
        if (w <= 0) continue;
        const b: number = boneIndices[stride * v + s]!;
        if (b === head) total += w;
        else pairs.push([palette[b]!, w]);
      }
      if (total <= 0) continue;
      pairs.push(
        ["head", total * (1 - u - l)],
        [side.upper, total * u],
        [side.lower, total * l],
      );
      const positive: [AutoMovieSkinJoint, number][] = pairs.filter(
        ([, w]) => w > 0,
      );
      if (stride === 4) {
        const shared: IAutoMovieHumanSkinWeightBinding =
          truncateAndNormalizeWeights(positive, "head");
        for (let s: number = 0; s < 4; ++s) {
          boneIndices[4 * v + s] = index.get(shared.joints[s]!)!;
          weights[4 * v + s] = shared.weights[s]!;
        }
      } else {
        positive.sort((a, b) => b[1] - a[1]);
        const kept = positive.slice(0, stride);
        const sum: number = kept.reduce((acc, [, w]) => acc + w, 0);
        const primary: number = index.get(kept[0]?.[0] ?? "head")!;
        for (let s: number = 0; s < stride; ++s) {
          const entry = kept[s];
          boneIndices[stride * v + s] = entry ? index.get(entry[0])! : primary;
          weights[stride * v + s] = entry && sum > 0 ? entry[1] / sum : 0;
        }
      }
    }
}
