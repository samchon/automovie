
import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import type { IHumanFaceRegion } from "./IHumanFaceRegion";
import type { IHumanFaceStations } from "./IHumanFaceStations";
import { spreadHumanRimSides } from "./spreadHumanRimSides";

/**
 * Tell which skin the head moves, and name the lip of the skin beside the mouth.
 *
 * Beside the mouth is the skin in front of the ears, between its corners and from the base of the
 * nose to the fold under the lower lip. A vertex there belongs to the lip whose rim is nearest along
 * the skin, and one that no such path reaches to the side of the line where the lips meet.
 *
 * @param input The skin, its weights, the lip of each vertex of the mouth's rim, the height in
 *   millimetres at which the lips meet, and the stations of the face.
 */
export function readHumanFaceRegion(input: {
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
  /** `[owner, station, phase]` per vertex. */
  readonly coordinates: ArrayLike<number>;
  readonly owners: readonly string[];
  readonly palette: readonly string[];
  readonly boneIndices: ArrayLike<number>;
  readonly weights: ArrayLike<number>;
  readonly rimSides: Int8Array;
  readonly coincident: ArrayLike<number>;
  readonly lipContact: (z: number) => number;
  readonly stations: IHumanFaceStations;
}): IHumanFaceRegion {
  const { positions, coordinates, palette, boneIndices, weights, rimSides, stations }: typeof input = input;
  const count: number = positions.length / 3;
  const stride: number = boneIndices.length / count;
  const lined: readonly boolean[] = input.owners.map((owner: string): boolean =>
    HUMAN_MOUTH_LINING_OWNERS.has(owner),
  );
  const isLining = (v: number): boolean => lined[coordinates[3 * v]!]!;
  const besideMouth = (v: number): boolean =>
    positions[3 * v]! >= stations.tragion[0] / 1000 &&
    Math.abs(positions[3 * v + 2]!) <= stations.cheilion[2] / 1000 &&
    positions[3 * v + 1]! >= stations.sublabiale[1] / 1000 &&
    positions[3 * v + 1]! <= stations.subnasale[1] / 1000;
  const lipSides: Int8Array = spreadHumanRimSides(
    positions, input.indices, rimSides, input.coincident,
    (v: number): boolean => !isLining(v) && besideMouth(v),
  );
  const moving: readonly boolean[] = palette.map((joint: string): boolean =>
    HEAD_JOINTS.has(joint),
  );
  const vertices: number[] = [];
  const head: number[] = [];
  const lips: number[] = [];
  const lining: number[] = [];
  for (let v: number = 0; v < count; ++v) {
    if (isLining(v)) {
      lining.push(v);
      continue;
    }
    let share: number = 0;
    for (let k: number = stride * v; k < stride * (v + 1); ++k)
      if (moving[boneIndices[k]!]) share += weights[k]!;
    if (share <= 0) continue;
    vertices.push(v);
    head.push(Math.min(1, share));
    lips.push(besideMouth(v) ? lipOf(v) : 0);
  }
  return {
    vertices: Int32Array.from(vertices),
    head: Float64Array.from(head),
    lips: Int8Array.from(lips),
    lining,
    lipSides,
  };

  function lipOf(v: number): number {
    return rimSides[v]! || lipSides[v]! ||
      (1000 * positions[3 * v + 1]! >= input.lipContact(1000 * positions[3 * v + 2]!) ? 1 : -1);
  }
}

/** The joints that carry the skin of the head. */
const HEAD_JOINTS: ReadonlySet<string> = new Set(["head", "jaw", "leftEye", "rightEye"]);
