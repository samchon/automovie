import type {
  AutoMovieHumanJointName,
  AutoMovieSkinJoint,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import { humanFootToeSourcesNames } from "../digit/foot-toe-sources/humanFootToeSourcesNames";

// SOMA-X supplies one ToeBase share per side. On the material chart of
// an individual digit that share belongs to its measured proximal pivot.
// Do not invent a split among its phalanges. On the foot chart it remains
// on the common carrier, whose pivot humanHumanoid places at the hallux.
export function registeredToePalette(
  skin: IAutoMovieMeshSkin,
  chart: Pick<IAutoMovieHumanPreparedSkin, "owners" | "coordinates">,
): IAutoMovieMeshSkin {
  const { owners, coordinates } = chart;
  const stride: number = skin.influences ?? 4;
  const joints: AutoMovieSkinJoint[] = skin.joints.slice();
  const boneIndices: Uint16Array = new Uint16Array(skin.boneIndices);
  const source: Int32Array = new Int32Array(owners.length).fill(-1);
  const target: Int32Array = new Int32Array(owners.length);
  for (const side of ["left", "right"] as const) {
    const slot: number = joints.indexOf(`${side}Toes`);
    const names: readonly string[] = humanFootToeSourcesNames(side);
    const roots: AutoMovieHumanJointName[] = [
      `${side}HalluxProximal`, `${side}Toe2Proximal`, `${side}Toe3Proximal`,
      `${side}Toe4Proximal`, `${side}Toe5Proximal`,
    ];
    for (const [index, root] of roots.entries()) {
      const owner: number = owners.indexOf(names[index]!);
      if (owner < 0) continue;
      if (slot < 0) throw new Error(`Missing toe carrier for ${root}.`);
      source[owner] = slot;
      target[owner] = joints.push(root) - 1;
    }
  }
  for (let v: number = 0; v < coordinates.length / 3; ++v) {
    const owner: number = coordinates[3 * v]!;
    const from: number = source[owner]!;
    if (from < 0) continue;
    const end: number = (v + 1) * stride;
    for (let k: number = v * stride; k < end; ++k)
      if (boneIndices[k] === from) boneIndices[k] = target[owner]!;
  }
  return { ...skin, joints, boneIndices };
}
