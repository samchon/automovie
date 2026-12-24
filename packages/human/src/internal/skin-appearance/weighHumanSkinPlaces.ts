import type {
  IAutoMovieHumanSkinSites,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import { smoothHumanRelief } from "../skin-relief/smoothHumanRelief";
import { unwrapHumanFacePoint } from "../skin-relief/unwrapHumanFacePoint";
import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";
import type { IHumanSkinSites } from "./IHumanSkinSites";

/**
 * Share every vertex of one rest skin out over the named places.
 *
 * The body's places follow the bones that carry the skin, so they hold for every
 * body. The trunk parts into its front and back by the direction the skin faces.
 * The face's places lie between the wearer's own landmarks. At every vertex the
 * places add up to one, and each passes smoothly into the next.
 *
 * Own: the widths of the passages. They only keep a density from ending in a line.
 *
 * @param skin The prepared rest generation.
 * @param regions Its nails.
 * @param sites Its bare skin and its face.
 * @param face Its facial landmarks, or null without a face.
 * @returns A reader that weighs every vertex by the shares of the places, zero
 *   wherever no mark may centre.
 */
export function weighHumanSkinPlaces(
  skin: Pick<IHumanSkinAppearanceSkin, "bodyMesh">,
  regions: Pick<IHumanSkinRegions, "edge" | "nail">,
  sites: Pick<IHumanSkinSites, "bare" | "face">,
  face: IHumanFaceLandmarks | null,
): (shares: IAutoMovieHumanSkinSites) => Float32Array {
  const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
    skin.bodyMesh,
  );
  const positions: ArrayLike<number> = buffers?.positions ??
    skin.bodyMesh.positions;
  const normals: ArrayLike<number> | null = buffers?.normals ??
    skin.bodyMesh.normals;
  if (normals === null)
    throw new Error("Skin places need a surface with normals.");
  const count: number = positions.length / 3;
  const binding: IAutoMovieMeshSkin | null = skin.bodyMesh.skin;
  const influences: number = binding?.influences ?? 4;
  const boneIndices: ArrayLike<number> = binding?.boneIndices ?? [];
  const boneWeights: ArrayLike<number> = binding?.weights ?? [];
  const parts: Uint8Array = Uint8Array.from(binding?.joints ?? [], partOf);
  const columns: Float32Array = new Float32Array(PLACES.length * count);
  const held: Float64Array = new Float64Array(PARTS.length + 1);
  for (let v: number = 0; v < count; ++v) {
    held.fill(0);
    for (
      let s: number = influences *
      v;
      s < Math.min(influences * (v + 1), boneIndices.length);
      ++s
    )
      held[parts[boneIndices[s]!]!]! += boneWeights[s]!;
    const v3: number = 3 * v;
    const x: number = positions[v3]!;
    const up: number = 1000 * positions[v3 + 1]!;
    const front: number = smoothHumanRelief(-0.2, 0.2, normals[v3]!);
    const facial: number = face === null ? 0 : sites.face[v]!;
    let forehead: number = 0;
    let nose: number = 0;
    let perioral: number = 0;
    let throat: number = 0;
    if (face !== null) {
      const across: number = Math.abs(
        unwrapHumanFacePoint(face, x, positions[v3 + 2]!),
      );
      forehead =
        smoothHumanRelief(face.browPeak[1] - 4, face.browPeak[1] + 4, up);
      const wing: number = face.noseWing[0];
      const slope: number = Math.max(
        0,
        Math.min(1, (up - face.noseBase) / (face.noseRoot[1] - face.noseBase)),
      );
      // The nose narrows from its wings to its root.
      const half: number = wing * (1.15 - 0.55 * slope);
      nose = (1 - forehead) *
        smoothHumanRelief(half + 2, half - 2, across) *
        smoothHumanRelief(face.noseBase - 2, face.noseBase + 2, up);
      const mouth: number = face.mouthCorner[0] + 6;
      perioral = (1 - forehead - nose) *
        smoothHumanRelief(mouth + 4, mouth - 4, across) *
        smoothHumanRelief(face.noseBase + 3, face.noseBase - 3, up);
      throat = smoothHumanRelief(face.mouthLine, face.menton, up);
    }
    const [other, head, neck, chest, waist, arm, hand, leg, foot]: Float64Array = held;
    // The face takes the head's skin first and then the neck's under the chin.
    const top: number = head! + neck!;
    const shown: number = Math.min(top, facial * top);
    const behind: number = head! - Math.min(head!, shown);
    const below: number = neck! - (shown - Math.min(head!, shown));
    const values: Record<keyof IAutoMovieHumanSkinSites, number> = {
      forehead: shown * forehead,
      nose: shown * nose,
      cheeks: shown * (1 - forehead - nose - perioral),
      perioral: shown * perioral,
      scalp: behind * (1 - throat),
      neck: below + behind * throat,
      chest: (chest! + other!) * front,
      back: (chest! + waist! + other!) * (1 - front),
      abdomen: waist! * front,
      arms: arm!,
      hands: hand!,
      legs: leg!,
      feet: foot!,
    };
    for (let p: number = 0; p < PLACES.length; ++p)
      columns[p * count + v] = values[PLACES[p]!];
  }
  const free: Float32Array = Float32Array.from(sites.bare);
  for (const { vertices, weights } of [regions.nail, regions.edge])
    for (let i: number = 0; i < vertices.length; ++i)
      free[vertices[i]!] = Math.max(0, free[vertices[i]!]! - weights[i]!);

  return (shares: IAutoMovieHumanSkinSites): Float32Array => {
    const out: Float32Array = new Float32Array(count);
    for (let p: number = 0; p < PLACES.length; ++p) {
      const share: number = shares[PLACES[p]!] ?? 0;
      if (share === 0) continue;
      for (let v: number = 0; v < count; ++v)
        out[v]! += share * columns[p * count +
        v]!;
    }
    for (let v: number = 0; v < count; ++v)
      out[v] = Math.min(1, out[v]! * free[v]!);
    return out;
  };
}

/** Row of `PARTS` that a joint belongs to, counted from one; zero for none. */
function partOf(joint: string): number {
  return 1 + PARTS.findIndex((pattern: RegExp): boolean => pattern.test(joint));
}

/**
 * Joints of the head, the neck, the upper trunk, the lower trunk, an arm, a
 * hand, a leg and a foot. A helper joint carries the name of its segment.
 */
const PARTS: readonly RegExp[] = [
  /^(head|jaw|tongue)|(Eye|Lid)$|Tongue/u,
  /^(neck|atlas)/u,
  /^(upperChest|chest)|(Shoulder|Scapula)$/u,
  /^(spine|hips)/u,
  /(Upper|Lower)Arm/u,
  /Hand|Thumb|Index|Middle|Ring|Little/u,
  /(Upper|Lower)Leg/u,
  /Foot|Toe|Subtalar|Midfoot|Hallux/u,
];

/** Every named place, in the order of the columns. */
const PLACES: readonly (keyof IAutoMovieHumanSkinSites)[] = [
  "forehead",
  "nose",
  "cheeks",
  "perioral",
  "scalp",
  "neck",
  "chest",
  "back",
  "abdomen",
  "arms",
  "hands",
  "legs",
  "feet",
];
