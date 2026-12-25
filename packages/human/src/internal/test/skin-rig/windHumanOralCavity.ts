import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_MOUTH_LINING_OWNERS } from "../../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import { windHumanSurface } from "./windHumanSurface";

export interface IHumanOralCavityWinding {
  readonly closed: boolean;
  readonly inside: boolean;
  readonly winding: number;
  readonly reason?: string;
}

/**
 * Evaluate solid-angle winding against a closed oral volume formed from the
 * skin's oral lining triangles and a planar fan cap sewn onto its actual rim.
 *
 * Rejects meshes without a valid `mouth.sac` owner, without oral lining
 * triangles, without a rim, or with an open, branching, or multi-loop rim that
 * cannot close one manifold volume.
 */
export function windHumanOralCavity(input: {
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
  readonly coordinates: ArrayLike<number>;
  readonly owners: readonly string[];
  readonly point: AutoMovieVector3Tuple;
}): IHumanOralCavityWinding {
  const { positions, indices, coordinates, owners, point } = input;
  const mouthSac: number = owners.indexOf("mouth.sac");
  if (mouthSac < 0)
    return { closed: false, inside: false, winding: 0, reason: "missing mouth.sac owner" };

  const ownerIsLining: Uint8Array = Uint8Array.from(owners, (name: string): number =>
    Number(HUMAN_MOUTH_LINING_OWNERS.has(name)),
  );
  const vertexCount: number = positions.length / 3;
  const isLiningVertex: Uint8Array = new Uint8Array(vertexCount);
  let hasSacVertex: boolean = false;
  for (let v: number = 0; v < vertexCount; ++v) {
    const owner: number = coordinates[3 * v]!;
    if (owner === mouthSac) hasSacVertex = true;
    if (owner >= 0 && owner < ownerIsLining.length && ownerIsLining[owner] === 1)
      isLiningVertex[v] = 1;
  }
  if (!hasSacVertex)
    return { closed: false, inside: false, winding: 0, reason: "no mouth.sac vertices" };

  // Collect all triangles incident to the oral lining and find uncanceled boundary half-edges.
  const liningTris: number[] = [];
  const halfEdges: Map<string, [number, number]> = new Map();
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    if (!(isLiningVertex[a] || isLiningVertex[b] || isLiningVertex[c])) continue;
    liningTris.push(a, b, c);
    for (const [u, v] of [[a, b], [b, c], [c, a]] as const) {
      const revKey: string = `${v}:${u}`;
      if (halfEdges.delete(revKey)) continue;
      const fwdKey: string = `${u}:${v}`;
      if (halfEdges.has(fwdKey))
        return { closed: false, inside: false, winding: 0, reason: "non-manifold lining half-edge" };
      halfEdges.set(fwdKey, [u, v]);
    }
  }
  if (liningTris.length === 0)
    return { closed: false, inside: false, winding: 0, reason: "no oral lining triangles" };
  if (halfEdges.size < 3)
    return { closed: false, inside: false, winding: 0, reason: "absent oral rim" };

  // Verify the boundary half-edges form one single simple closed loop.
  const nextOf: Map<number, number> = new Map();
  const inCount: Map<number, number> = new Map();
  for (const [u, v] of halfEdges.values()) {
    if (nextOf.has(u))
      return { closed: false, inside: false, winding: 0, reason: "branching oral rim" };
    nextOf.set(u, v);
    inCount.set(v, (inCount.get(v) ?? 0) + 1);
  }
  if (nextOf.size !== inCount.size)
    return { closed: false, inside: false, winding: 0, reason: "open oral rim" };
  for (const count of inCount.values()) {
    if (count !== 1)
      return { closed: false, inside: false, winding: 0, reason: "non-simple oral rim" };
  }
  const start: number = nextOf.keys().next().value!;
  const rim: number[] = [];
  let cursor: number = start;
  do {
    rim.push(cursor);
    const next: number | undefined = nextOf.get(cursor);
    if (next === undefined)
      return { closed: false, inside: false, winding: 0, reason: "unclosable oral rim" };
    cursor = next;
  } while (cursor !== start && rim.length <= nextOf.size);
  if (cursor !== start || rim.length !== nextOf.size)
    return { closed: false, inside: false, winding: 0, reason: "multi-loop oral rim" };

  // Compact lining vertices plus a single rim-centroid vertex and fan-cap the rim with opposite orientation.
  const remap: Map<number, number> = new Map();
  const compactPositions: number[] = [];
  const indexOf = (v: number): number => {
    const existing: number | undefined = remap.get(v);
    if (existing !== undefined) return existing;
    const id: number = compactPositions.length / 3;
    remap.set(v, id);
    compactPositions.push(positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!);
    return id;
  };
  const compactIndices: number[] = [];
  for (let i: number = 0; i < liningTris.length; i += 3) {
    compactIndices.push(
      indexOf(liningTris[i]!),
      indexOf(liningTris[i + 1]!),
      indexOf(liningTris[i + 2]!),
    );
  }
  let cx: number = 0;
  let cy: number = 0;
  let cz: number = 0;
  for (const v of rim) {
    cx += positions[3 * v]!;
    cy += positions[3 * v + 1]!;
    cz += positions[3 * v + 2]!;
  }
  const capVertex: number = compactPositions.length / 3;
  compactPositions.push(cx / rim.length, cy / rim.length, cz / rim.length);
  for (const [u, v] of halfEdges.values()) {
    compactIndices.push(indexOf(v), indexOf(u), capVertex);
  }

  const winding: number = windHumanSurface(compactPositions, compactIndices, point);
  return { closed: true, inside: Math.abs(winding) > 0.5, winding };
}
