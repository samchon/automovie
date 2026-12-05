import {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftTethers,
} from "@automovie/interface";

import { AutoMovieEngineSoftBody } from "../../soft/AutoMovieEngineSoftBody";
import { AutoMovieEngineSoftBodyNeighbours } from "../../soft/AutoMovieEngineSoftBodyNeighbours";
import { popBinaryMinHeap } from "../priority-queue/popBinaryMinHeap";
import { pushBinaryMinHeap } from "../priority-queue/pushBinaryMinHeap";
import type { ISoftBodyTetherState } from "./ISoftBodyTetherState";

/**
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
) => ISoftBodyTetherState {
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
  ): ISoftBodyTetherState => {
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
        pushBinaryMinHeap(heap, { distance: 0, particle }, before);
      }
    while (heap.length !== 0) {
      const current: IHeapEntry = popBinaryMinHeap(heap, before);
      // A stale entry: the particle was reached by a shorter path after it was
      // pushed, and that path has already been relaxed.
      if (current.distance > distance[current.particle]) continue;
      for (const { other, rest } of edges[current.particle]!) {
        const next: number = current.distance + rest;
        if (next < distance[other]) {
          distance[other] = next;
          root[other] = root[current.particle];
          pushBinaryMinHeap(heap, { distance: next, particle: other }, before);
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


/**
 * One surface edge of a particle.
 */
interface IEdge {
  /**
   * The particle at its other end.
   */
  other: number;

  /**
   * Its rest length, metres.
   */
  rest: number;
}

/**
 * One open path in the Dijkstra frontier.
 */
interface IHeapEntry {
  distance: number;
  particle: number;
}

/** Order the frontier by ascending path length, then particle index. */
function before(a: IHeapEntry, b: IHeapEntry): boolean {
  return (
    a.distance < b.distance ||
    (a.distance === b.distance && a.particle < b.particle)
  );
}
