import type {
  AutoMovieHumanJointName,
  AutoMovieSkinJoint,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import { humanFootToeSourcesNames } from "../digit/foot-toe-sources/humanFootToeSourcesNames";

// SOMA-X supplies one ToeBase share per side. On the material chart of
// an individual digit that share belongs to its measured proximal pivot.
// Do not invent a split among its phalanges. On the foot chart it remains
// on the common carrier, whose pivot humanHumanoid places at the hallux.
export function registeredToePalette(
  skin: IAutoMovieMeshSkin,
  chart: Pick<IAutoMovieHumanPreparedSkin, "owners" | "coordinates"> & {
    readonly bodyMesh?: Pick<IAutoMovieMesh, "physicalVertices">;
  },
): IAutoMovieMeshSkin {
  const { owners, coordinates } = chart;
  const stride: number = skin.influences ?? 4;
  const joints: AutoMovieSkinJoint[] = skin.joints.slice();
  const boneIndices: Uint16Array = new Uint16Array(skin.boneIndices);
  const source: Int32Array = new Int32Array(owners.length).fill(-1);
  const target: Int32Array = new Int32Array(owners.length);
  const digits = ["big", "index", "middle", "ring", "little"];
  for (const side of ["left", "right"] as const) {
    const slot: number = joints.indexOf(`${side}Toes`);
    const names: readonly string[] = humanFootToeSourcesNames(side);
    const roots: AutoMovieHumanJointName[] = [
      `${side}HalluxProximal`, `${side}Toe2Proximal`, `${side}Toe3Proximal`,
      `${side}Toe4Proximal`, `${side}Toe5Proximal`,
    ];
    for (const [index, root] of roots.entries()) {
      // Paired lofts author the +Z (right) half and reflect it across the midline.
      const paired = `toe.${digits[index]}${side === "left" ? ".mirror" : ""}`;
      const charts = [owners.indexOf(names[index]!), owners.indexOf(paired)];
      if (charts.every((owner) => owner < 0)) continue;
      if (slot < 0) throw new Error(`Missing toe carrier for ${root}.`);
      const pivot = joints.push(root) - 1;
      for (const owner of charts) if (owner >= 0) {
        source[owner] = slot;
        target[owner] = pivot;
      }
    }
  }
  // prepareHumanPhysicalVertices assigns one source index per weld. A web
  // and its digit may emit separate rows for that same material point.
  const physical = chart.bodyMesh?.physicalVertices;
  const seams = new Map<number, number>();
  if (physical) for (let v = 0; v < physical.vertices.length; ++v) {
    const id = physical.vertices[v];
    const owner = coordinates[3 * v]!;
    if (typeof id !== "number" || source[owner]! < 0) continue;
    const prior = seams.get(id);
    if (prior !== undefined && target[prior] !== target[owner])
      throw new Error("A toe seam cannot follow two different pivots.");
    seams.set(id, owner);
  }
  for (let v: number = 0; v < coordinates.length / 3; ++v) {
    const id = physical?.vertices[v];
    const digit = typeof id === "number" ? seams.get(id) : undefined;
    const owner = digit === undefined ? coordinates[3 * v]! : digit;
    const from: number = source[owner]!;
    if (from < 0) continue;
    const end: number = (v + 1) * stride;
    for (let k: number = v * stride; k < end; ++k)
      if (boneIndices[k] === from) boneIndices[k] = target[owner]!;
  }
  return { ...skin, joints, boneIndices };
}
