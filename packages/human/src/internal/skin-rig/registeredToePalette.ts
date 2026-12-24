import type {
  AutoMovieHumanJointName,
  AutoMovieSkinJoint,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import { humanFootToeSourcesNames } from "../digit/foot-toe-sources/humanFootToeSourcesNames";

/**
 * Divide the donor ToeBase share between the web and the exposed digit.
 * A nail turns with its digit entirely. Call once at binding. The normalized
 * drawing keeps both slots on the same carrier and shares its weights with
 * the anatomical palette. A vertex whose influences are all taken cannot hold
 * both, so it follows the one with the greater share.
 *
 * @param notes Takes an entry for the vertices that follow one of the two only.
 */
export function registeredToePalette(
  skin: IAutoMovieMeshSkin,
  chart: Pick<IAutoMovieHumanPreparedSkin, "owners" | "coordinates"> & {
    readonly bodyMesh?: Partial<Pick<IAutoMovieMesh, "physicalVertices" | "indices">>;
  },
  notes: IAutoMovieConstructionDiagnostic[] = [],
): IAutoMovieMeshSkin {
  const { owners, coordinates } = chart;
  const stride: number = skin.influences ?? 4;
  const joints: AutoMovieSkinJoint[] = skin.joints.slice();
  const boneIndices: Uint16Array = new Uint16Array(skin.boneIndices);
  const source: Int32Array = new Int32Array(owners.length).fill(-1);
  const target: Int32Array = new Int32Array(owners.length).fill(-1);
  const nail: Uint8Array = new Uint8Array(owners.length);
  const digits = ["big", "index", "middle", "ring", "little"];
  for (const side of ["left", "right"] as const) {
    const slot: number = joints.indexOf(`${side}Toes`);
    const names: readonly string[] = humanFootToeSourcesNames(side);
    const roots: AutoMovieHumanJointName[] = [
      `${side}HalluxProximal`,
      `${side}Toe2Proximal`,
      `${side}Toe3Proximal`,
      `${side}Toe4Proximal`,
      `${side}Toe5Proximal`,
    ];
    for (const [index, root] of roots.entries()) {
      // Paired lofts author the +Z (right) half and reflect it across the midline.
      const paired = `toe.${digits[index]}${side === "left" ? ".mirror" : ""}`;
      const plate: number = owners.indexOf(`${names[index]!}.nail`);
      if (plate >= 0) nail[plate] = 1;
      const charts = [
        owners.indexOf(names[index]!),
        owners.indexOf(paired),
        plate,
      ];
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
    if (
      prior !== undefined &&
      target[coordinates[3 *
      prior]!] !== target[owner]
    )
      throw new Error("A toe seam cannot follow two different pivots.");
    seams.set(id, v);
  }
  // Find the last material station that still meets the web. The cut
  // runs obliquely around the digit, so its first station is too early.
  const indices = chart.bodyMesh?.indices;
  const web = new Float64Array(owners.length).fill(-Infinity);
  const tip = new Float64Array(owners.length).fill(-Infinity);
  if (indices) for (let t = 0; t < indices.length; t += 3) {
    for (let j = 0; j < 3; ++j) {
      const v = indices[t + j]!;
      const owner = coordinates[3 * v]!;
      if (source[owner]! < 0) continue;
      const station = coordinates[3 * v + 1]!;
      tip[owner] = Math.max(tip[owner]!, station);
      // The border of a nail lies within its digit.
      if (target[coordinates[3 *
        indices[t +
        (j +
        1) % 3]!]!] !== target[owner] ||
          target[coordinates[3 * indices[t + (j + 2) % 3]!]!] !== target[owner])
        web[owner] = Math.max(web[owner]!, station);
    }
  }
  const splits: number[] = [];
  const crowded: number[] = [];
  for (let v: number = 0; v < coordinates.length / 3; ++v) {
    const id = physical?.vertices[v];
    const row = typeof id === "number" ? (seams.get(id) ?? v) : v;
    const owner = coordinates[3 * row]!;
    const from: number = source[owner]!;
    if (from < 0) continue;
    const start = web[owner]!;
    const span = tip[owner]! - start;
    // Keep the common carrier through the last attached section. The
    // free pad takes the full rotation by the middle of the exposed ray.
    let gain = 1;
    if (!nail[owner] && start > -Infinity && span > 0) {
      const u = Math.min(
        1,
        Math.max(0, 2 * (coordinates[3 * row + 1]! - start) / span),
      );
      gain = u * u * (3 - 2 * u);
    }
    if (!gain) continue;
    const end = (v + 1) * stride;
    for (let k = v * stride; k < end; ++k) {
      if (skin.boneIndices[k] !== from || !skin.weights[k]) continue;
      const total = Math.round(skin.weights[k]! * 65535);
      const share = Math.round(total * gain);
      if (!share) continue;
      if (share < total) {
        let spare = v * stride;
        while (spare < end && skin.weights[spare]) ++spare;
        if (spare < end) {
          boneIndices[spare] = from;
          splits.push(k, spare, share);
        } else {
          crowded.push(v);
          if (2 * share < total) continue;
        }
      }
      boneIndices[k] = target[owner]!;
    }
  }
  if (crowded.length) notes.push({
    node: "toes",
    contract: "the web of the toes moves with the foot and the toe",
    detail: `${crowded.length} vertices between the web and a toe, the first of them vertex ${crowded[0]}, already follow ${stride} joints. Each follows either the web or its toe alone, so the skin folds sharply there when the toe bends.`,
  });
  // Commit after every row is read. Both slots reference the
  // same carrier on the normalized drawing, preserving its packed share
  // exactly. The anatomical palette alone separates the two pivots.
  for (let i = 0; i < splits.length; i += 3) {
    const slot = splits[i]!;
    const spare = splits[i + 1]!;
    const share = splits[i + 2]!;
    const total = Math.round(skin.weights[slot]! * 65535);
    skin.boneIndices[spare] = skin.boneIndices[slot]!;
    skin.weights[slot] = Math.fround(share / 65535);
    skin.weights[spare] = Math.fround((total - share) / 65535);
  }
  return { ...skin, joints, boneIndices };
}
