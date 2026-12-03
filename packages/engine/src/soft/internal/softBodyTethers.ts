import {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftTethers,
} from "@automovie/interface";

import { AutoMovieEngineSoftBodyNeighbours } from "../AutoMovieEngineSoftBodyNeighbours";
import { AutoMovieEngineSoftBody } from "../AutoMovieEngineSoftBody";

/*
 * Prepare a domain's tethers, read by the particles a step holds. Each free
 * particle is tethered to its geodesically nearest held particle, with the
 * tether's length from the domain's rest coordinates: each particle's root (-1
 * for none, and for every held particle) and its maximum distance from the
 * root, metres.
 *
 * Ported whole from Jolt Physics (MIT), `SoftBodySharedSettings.cpp`:
 * `CalculateClosestKinematic` (Dijkstra from every kinematic vertex along the
 * edge constraints) and the LRA creation in `CreateConstraints`. As in Jolt,
 * the root is the geodesically nearest held particle for both distance kinds;
 * `euclidean` then measures the straight rest distance to that root and
 * `geodesic` the path length. The edges walked are the lattice's structural and
 * shear rest edges, the surface edges Jolt's edge constraints hold; second
 * neighbours are bending, not surface. The heap pops by distance, then by
 * particle index, and a particle takes a new root only for a strictly shorter
 * path, so equal paths resolve the same way on every run. A particle no held
 * particle reaches keeps root -1 and is not tethered.
 */
export function prepareSoftBodyTethers(
  domain: IAutoMovieSoftBodyDomain,
  tethers: IAutoMovieSoftTethers,
): (
  inverseMass: Float64Array<ArrayBufferLike>,
) => prepareSoftBodyTethers.IResult {
  const columns: number = domain.lattice.columns;
  const rows: number = domain.lattice.rows;
  const count: number = columns * rows;
  // Each particle's surface edges.
  const edges: IEdge[][] = [];
  for (let particle: number = 0; particle < count; ++particle) {
    const column: number = particle % columns;
    const row: number = (particle - column) / columns;
    const around: IEdge[] = [];
    for (
      let at: number = 0;
      at < AutoMovieEngineSoftBodyNeighbours.length;
      ++at
    ) {
      if (AutoMovieEngineSoftBodyNeighbours[at][2] === 2) continue;
      const other: number = AutoMovieEngineSoftBody.softBodyNeighbourOf(
        columns,
        rows,
        column,
        row,
        at,
      );
      if (other < 0) continue;
      around.push({
        other,
        rest: AutoMovieEngineSoftBody.softBodyParticleDistance(
          domain.rest,
          particle,
          other,
        ),
      });
    }
    edges.push(around);
  }
  return (
    inverseMass: Float64Array<ArrayBufferLike>,
  ): prepareSoftBodyTethers.IResult => {
    const root: Int32Array<ArrayBuffer> = new Int32Array(count).fill(-1);
    const length: Float64Array<ArrayBuffer> = new Float64Array(count);
    const distance: Float64Array<ArrayBuffer> = new Float64Array(count).fill(
      Infinity,
    );
    const heap: IHeapEntry[] = [];
    for (let particle: number = 0; particle < count; ++particle)
      if (inverseMass[particle] === 0) {
        root[particle] = particle;
        distance[particle] = 0;
        push(heap, { distance: 0, particle });
      }
    while (heap.length !== 0) {
      const current: IHeapEntry = pop(heap);
      // A stale entry: the particle was reached by a shorter path after it was
      // pushed, and that path has already been relaxed.
      if (current.distance > distance[current.particle]) continue;
      for (const { other, rest } of edges[current.particle]!) {
        const next: number = current.distance + rest;
        if (next < distance[other]) {
          distance[other] = next;
          root[other] = root[current.particle];
          push(heap, { distance: next, particle: other });
        }
      }
    }
    for (let particle: number = 0; particle < count; ++particle) {
      if (inverseMass[particle] === 0 || root[particle] < 0) {
        root[particle] = -1;
        continue;
      }
      length[particle] =
        tethers.stretch *
        (tethers.distance === "geodesic"
          ? distance[particle]
          : AutoMovieEngineSoftBody.softBodyParticleDistance(
              domain.rest,
              root[particle],
              particle,
            ));
    }
    return { root, length };
  };
}

/*
 * Companion types of prepareSoftBodyTethers.
 */
export namespace prepareSoftBodyTethers {
  /*
   * The tethers of one set of held particles, by particle.
   */
  export interface IResult {
    /*
     * Each particle's root, -1 for none.
     */
    root: Int32Array<ArrayBufferLike>;

    /*
     * Each particle's largest distance from its root, metres.
     */
    length: Float64Array<ArrayBufferLike>;
  }
}

/*
 * One surface edge of a particle.
 */
interface IEdge {
  /*
   * The particle at its other end.
   */
  other: number;

  /*
   * Its rest length, metres.
   */
  rest: number;
}

/*
 * One open path in the Dijkstra frontier.
 */
interface IHeapEntry {
  distance: number;
  particle: number;
}

/*
 * The strict total order of the frontier: shorter first, then lower index.
 */
function before(a: IHeapEntry, b: IHeapEntry): boolean {
  return (
    a.distance < b.distance ||
    (a.distance === b.distance && a.particle < b.particle)
  );
}

/*
 * Insert one entry into a binary min-heap.
 */
function push(heap: IHeapEntry[], entry: IHeapEntry): void {
  heap.push(entry);
  let at: number = heap.length - 1;
  while (at > 0) {
    const parent: number = (at - 1) >> 1;
    if (!before(heap[at]!, heap[parent]!)) break;
    [heap[at], heap[parent]] = [heap[parent]!, heap[at]!];
    at = parent;
  }
}

/*
 * Remove and return the least entry of a non-empty binary min-heap.
 */
function pop(heap: IHeapEntry[]): IHeapEntry {
  const top: IHeapEntry = heap[0]!;
  const last: IHeapEntry = heap.pop()!;
  if (heap.length === 0) return top;
  heap[0] = last;
  let at: number = 0;
  for (;;) {
    const left: number = 2 * at + 1;
    const right: number = left + 1;
    let least: number = at;
    if (left < heap.length && before(heap[left]!, heap[least]!)) least = left;
    if (right < heap.length && before(heap[right]!, heap[least]!))
      least = right;
    if (least === at) return top;
    [heap[at], heap[least]] = [heap[least]!, heap[at]!];
    at = least;
  }
}
