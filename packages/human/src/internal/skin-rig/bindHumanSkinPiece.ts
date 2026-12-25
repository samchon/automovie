import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IHumanSkinChainRig } from "./IHumanSkinChainRig";
import type { IHumanSkinPiece } from "./IHumanSkinPiece";
import type { IHumanSkinSlide } from "./IHumanSkinSlide";
import { quantizeSkinWeightsU16 } from "./archive/quantizeSkinWeightsU16";
import { packHumanSkinSlotWeights } from "./packHumanSkinSlotWeights";
import { smoothSkinNormals } from "./smoothSkinNormals";

/**
 * Hang one part beside the skin of the body on its link, or on the chain that it bends with.
 *
 * A part on a link that the skin does not have is left out, and one whose chain is not there is
 * rigid. Both are told.
 *
 * @param piece The part.
 * @param rig.links Every link that a part may name.
 * @param rig.chains The chains by the name that a part asks for.
 * @param rig.slides The slides of what each link carries, beyond its turn.
 * @param rig.notes Takes an entry for what is not drawn as stated.
 * @returns The part, or `undefined` where it is left out.
 */
export function bindHumanSkinPiece(
  piece: IHumanSkinPiece,
  { links, chains, slides, notes }: {
    readonly links: ReadonlySet<string>;
    readonly chains: ReadonlyMap<string, IHumanSkinChainRig>;
    readonly slides: ReadonlyMap<string, readonly IHumanSkinSlide[]>;
    readonly notes: IAutoMovieConstructionDiagnostic[];
  },
): IAutoMovieHumanPreparedSkinMouthPart | undefined {
  const { name, joint, material, chain } = piece;
  if (!links.has(joint)) {
    notes.push({
      node: name,
      contract: "a piece hangs from a link of the skin",
      detail: `The skin has no link ${joint}, so ${name} is left out.`,
    });
    return undefined;
  }
  const bends: IHumanSkinChainRig | undefined = chain === undefined ? undefined : chains.get(chain);
  if (chain !== undefined && !bends) notes.push({
    node: name,
    contract: "a piece bends with a chain of the skin",
    detail: `The skin has no chain ${chain}, so ${name} is rigid on ${joint}.`,
  });
  return { bone: joint, name, material, mesh: skinnedMesh(piece, slides.get(joint) ?? [], bends, links) };
}

/**
 * A piece's rest mesh with smooth normals, skinned to its link, with a target per
 * slide that shifts every vertex alike, or to the links of its chain, whose first one slides.
 *
 * A piece that bends keeps as many links per vertex as the skin of the body. A vertex to
 * which its chain gives no weight stays on the first link.
 */
function skinnedMesh(
  piece: IHumanSkinPiece,
  shifts: readonly IHumanSkinSlide[],
  chain: IHumanSkinChainRig | undefined,
  links: ReadonlySet<string>,
): IAutoMovieMesh {
  const positions: number[] = Array.from(piece.positions);
  const indices: number[] = Array.from(piece.indices);
  const count: number = positions.length / 3;
  const slides: readonly IHumanSkinSlide[] = chain ? [] : shifts;
  const joints: string[] = chain ? chain.helpers.map(({ bone }) => bone) : [piece.joint];
  if (chain?.anchors !== undefined) {
    const seen: Set<string> = new Set(joints);
    for (const anchor of chain.anchors) {
      if (links.has(anchor) && !seen.has(anchor)) {
        seen.add(anchor);
        joints.push(anchor);
      }
    }
  }
  const stride: 4 | 8 = chain ? 8 : 4;
  const boneIndices: number[] = new Array<number>(stride * count).fill(0);
  const weights: number[] = Array.from({ length: stride * count }, (_: unknown, k: number): number =>
    k % stride === 0 ? 1 : 0);
  if (chain) {
    const weigh: ReturnType<IHumanSkinChainRig["weigh"]> = chain.weigh(piece);
    const slotOf: ReadonlyMap<string, number> = new Map(
      joints.map((joint: string, slot: number): [string, number] => [joint, slot]),
    );
    const accumulated: Float64Array = new Float64Array(joints.length);
    const used: Int32Array = new Int32Array(joints.length);
    const largest: Float64Array = new Float64Array(stride + 1);
    const slots: Int32Array = new Int32Array(joints.length);
    const shares: Float64Array = new Float64Array(joints.length);
    for (let v: number = 0; v < count; ++v) {
      let listed: number = 0;
      for (const [joint, weight] of weigh(v)) {
        const slot: number = slotOf.get(joint)!;
        accumulated[slot] = weight;
        used[listed++] = slot;
      }
      packHumanSkinSlotWeights(
        accumulated, used, listed, stride, largest, slots, shares,
        boneIndices, weights, stride * v,
      );
    }
  }
  const compactWeights: number[] | Float32Array =
    chain ? quantizeSkinWeightsU16(weights, stride) : weights;
  return {
    positions,
    normals: smoothSkinNormals(positions, indices),
    uvs: null,
    indices,
    skin: {
      joints, boneIndices, weights: compactWeights, method: "dual-quaternion",
      // One screening length across the part, including the share of its first link. A wave one
      // thickness long keeps half its amplitude, as on the body: the Helmholtz response is
      // 1 / (1 + (k r)^2).
      ...(chain && {
        influences: stride,
        strain: { maximum: 2, radii: new Array<number>(joints.length).fill(chain.thickness / (2 * Math.PI)) },
      }),
    },
    ...(slides.length === 0
      ? {}
      : {
          targets: slides.map(
            (slide: IHumanSkinSlide): IAutoMovieMeshMorphTarget => ({
              name: slide.name,
              positions: Array.from(
                { length: 3 * count },
                (_: unknown, k: number): number => slide.shift[k % 3]!,
              ),
              normals: null,
            }),
          ),
        }),
  };
}
