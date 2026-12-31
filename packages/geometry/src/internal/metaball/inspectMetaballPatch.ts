import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { prepareMeshSelfContact } from "../mesh-crossing/prepareMeshSelfContact";
import { signedMeshVolume } from "../mesh-inspection/signedMeshVolume";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IMetaballReach } from "./IMetaballReach";

/**
 * Tell whether an edited mesh is sound, reading only what lies beside the edit.
 *
 * The mesh before the edit passed `inspectMetaballMesh`, its vertices lay apart
 * beyond the weld distance, and the faces round each vertex formed one closed
 * fan. A pair of faces, a pair of vertices or a fan that the edit did not touch
 * still passes while the tolerances have not grown. What it did touch lies in
 * the changed tiles and those beside them, so the same tests run there. Only
 * the volume sums all faces.
 *
 * @returns False where this does not prove the mesh sound. The whole inspection
 *   then decides.
 */
export function inspectMetaballPatch(props: {
  readonly positions: readonly number[];
  readonly indices: readonly number[];
  readonly reach: IMetaballReach;
  /** Reach of the mesh before the edit. */
  readonly before: IMetaballReach;
  /** Lattice step in metres. */
  readonly spacing: number;
  /** Runs of faces in the changed tiles and those beside them, ascending, each up to but without its end. */
  readonly faces: readonly (readonly [number, number])[];
  /** Runs of the vertices that these tiles introduce. */
  readonly vertices: readonly (readonly [number, number])[];
  /** Vertices that gained or lost a face. */
  readonly changed: ReadonlySet<number>;
}): boolean {
  const { positions, indices, reach, before } = props;
  if (reach.points > before.points || reach.faces > before.faces) return false;
  // Two tiles that do not touch are a whole cell apart. The weld distance is
  // far wider than the rounding of a crossing, so neither spans a cell.
  if (2 * weldDistance(reach.points) >= props.spacing) return false;

  const local: Int32Array = new Int32Array(positions.length / 3).fill(-1);
  const points: number[] = [];
  const corners: number[] = [];
  const place = (vertex: number): number => {
    let id: number = local[vertex]!;
    if (id < 0) {
      id = points.length / 3;
      local[vertex] = id;
      points.push(positions[3 * vertex]!, positions[3 * vertex + 1]!, positions[3 * vertex + 2]!);
    }
    return id;
  };
  const take = (face: number): void => {
    for (let i: number = 3 * face; i < 3 * face + 3; ++i) corners.push(place(indices[i]!));
  };
  // The farthest face and vertex give this part the tolerances of the whole mesh.
  // Faces keep their order, in which the crossing test reads a pair.
  let farthest: number = reach.face;
  for (const [from, end] of props.faces) {
    if (farthest < from) take(farthest);
    if (farthest < end) farthest = Infinity;
    for (let face: number = from; face < end; ++face) take(face);
  }
  if (farthest !== Infinity) take(farthest);
  for (const [from, end] of props.vertices)
    for (let vertex: number = from; vertex < end; ++vertex) place(vertex);
  place(reach.point);
  if (!closesFans(corners, points.length / 3, props.changed, local)) return false;

  const volume: number = signedMeshVolume(positions, indices, reach.points);
  if (volume <= 0 || overflowsBinary64(volume)) return false;

  const apart: { every: boolean } = { every: false };
  const read = prepareMeshSelfContact(
    { positions: points, normals: null, indices: corners, uvs: null, skin: null },
    (welded) => {
      apart.every = welded.every((id, vertex) => id === vertex);
    },
  );
  return apart.every && read(points, undefined, true).crossings.length === 0;
}

/** Whether the faces round each changed vertex form one closed fan that is wound one way. */
function closesFans(
  corners: readonly number[],
  count: number,
  changed: ReadonlySet<number>,
  local: Int32Array,
): boolean {
  // The third corner of the face on each directed edge.
  const thirds: Map<number, number> = new Map();
  const sizes: Uint32Array = new Uint32Array(count);
  const firsts: Int32Array = new Int32Array(count);
  for (let k: number = 0; k < corners.length; k += 3)
    for (let i: number = 0; i < 3; ++i) {
      const a: number = corners[k + i]!;
      const b: number = corners[k + (i + 1) % 3]!;
      const edge: number = a * count + b;
      if (thirds.has(edge)) return false;
      thirds.set(edge, corners[k + (i + 2) % 3]!);
      sizes[a] = sizes[a]! + 1;
      firsts[a] = b;
    }
  for (const vertex of changed) {
    const id: number = local[vertex]!;
    // A vertex without faces bounds nothing.
    if (id < 0 || sizes[id] === 0) continue;
    let at: number = firsts[id]!;
    let faces: number = 0;
    do {
      const next: number | undefined = thirds.get(id * count + at);
      if (next === undefined) return false;
      at = next;
      ++faces;
    } while (at !== firsts[id] && faces < sizes[id]!);
    if (at !== firsts[id] || faces !== sizes[id]) return false;
  }
  return true;
}
