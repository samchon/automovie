import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";
import type { IHumanMouthLining } from "./IHumanMouthLining";
import { readPreparedMeshBuffers } from "./archive/readPreparedMeshBuffers";

/** The lining's local triangles and the body vertex at each local index. */
export function pickHumanMouthLining(
  prepared: Pick<
    IAutoMovieHumanPreparedSkin,
    "bodyMesh" | "coordinates" | "owners"
  >,
): IHumanMouthLining {
  const triangles: ArrayLike<number> | null =
    readPreparedMeshBuffers(prepared.bodyMesh)?.indices ??
    prepared.bodyMesh.indices;
  if (triangles === null)
    throw new Error("A prepared Human skin needs indexed body triangles.");
  const ownerLining: Uint8Array = new Uint8Array(prepared.owners.length);
  for (let i: number = 0; i < prepared.owners.length; ++i)
    if (HUMAN_MOUTH_LINING_OWNERS.has(prepared.owners[i]!)) ownerLining[i] = 1;
  const coordinates: ArrayLike<number> = prepared.coordinates;
  const remap: Int32Array = new Int32Array(coordinates.length / 3).fill(-1);
  const indices: number[] = [];
  const vertices: number[] = [];
  for (let i: number = 0; i < triangles.length; i += 3) {
    const a: number = triangles[i]!;
    const b: number = triangles[i + 1]!;
    const c: number = triangles[i + 2]!;
    if (
      ownerLining[coordinates[3 * a]!] === 0 &&
      ownerLining[coordinates[3 * b]!] === 0 &&
      ownerLining[coordinates[3 * c]!] === 0
    )
      continue;
    let ra: number = remap[a]!;
    if (ra < 0) {
      ra = vertices.length;
      remap[a] = ra;
      vertices.push(a);
    }
    let rb: number = remap[b]!;
    if (rb < 0) {
      rb = vertices.length;
      remap[b] = rb;
      vertices.push(b);
    }
    let rc: number = remap[c]!;
    if (rc < 0) {
      rc = vertices.length;
      remap[c] = rc;
      vertices.push(c);
    }
    indices.push(ra, rb, rc);
  }
  return { indices, vertices };
}
