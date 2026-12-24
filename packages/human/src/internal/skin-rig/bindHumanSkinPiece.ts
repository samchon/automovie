import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IHumanSkinChainRig } from "./IHumanSkinChainRig";
import type { IHumanSkinPiece } from "./IHumanSkinPiece";
import type { IHumanSkinSlide } from "./IHumanSkinSlide";
import type { IHumanSkinWeightBinding } from "./IHumanSkinWeightBinding";
import { quantizeSkinWeightsU16 } from "./archive/quantizeSkinWeightsU16";
import { smoothSkinNormals } from "./smoothSkinNormals";
import { truncateAndNormalizeWeights } from "./truncateAndNormalizeWeights";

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
  return { bone: joint, name, material, mesh: skinnedMesh(piece, slides.get(joint) ?? [], bends) };
}

/**
 * A piece's rest mesh with smooth normals, skinned to its link, with a target per
 * slide that shifts every vertex alike, or to the links of its chain, whose first one slides.
 */
function skinnedMesh(
  piece: IHumanSkinPiece,
  shifts: readonly IHumanSkinSlide[],
  chain: IHumanSkinChainRig | undefined,
): IAutoMovieMesh {
  const positions: number[] = Array.from(piece.positions);
  const indices: number[] = Array.from(piece.indices);
  const count: number = positions.length / 3;
  const slides: readonly IHumanSkinSlide[] = chain ? [] : shifts;
  const seat: string = chain ? chain.helpers[0]!.bone : piece.joint;
  const weigh: ReturnType<IHumanSkinChainRig["weigh"]> | undefined = chain?.weigh(piece);
  const joints: string[] = [seat];
  const jointIndex: Map<string, number> = new Map([[seat, 0]]);
  const boneIndices: number[] = new Array<number>(4 * count).fill(0);
  const weights: number[] = new Array<number>(4 * count).fill(0);
  for (let v: number = 0; v < count; ++v) {
    if (!weigh) {
      weights[4 * v] = 1;
      continue;
    }
    const binding: IHumanSkinWeightBinding = truncateAndNormalizeWeights(weigh(v));
    for (let k: number = 0; k < 4; ++k) {
      const joint: string = binding.joints[k];
      let index: number | undefined = jointIndex.get(joint);
      if (index === undefined) {
        index = joints.length;
        joints.push(joint);
        jointIndex.set(joint, index);
      }
      boneIndices[4 * v + k] = index;
      weights[4 * v + k] = binding.weights[k];
    }
  }
  const compactWeights: number[] | Float32Array =
    chain ? quantizeSkinWeightsU16(weights, 4) : weights;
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
