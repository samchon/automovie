import type * as AutoMovieGeometrySpatialSearchOperations from "../../operations/AutoMovieGeometrySpatialSearchOperations";
import type { IRayRefitTopology } from "./IRayRefitTopology";

/** Keep one slot per referenced vertex, even for a small subset of a mesh. */
export function prepareRayRefitTopology(
  tree: IRayHierarchy,
  vertices: number,
  corners: ArrayLike<number>,
): IRayRefitTopology {
  const { leftChild, rightChild, first, span, order } = tree;
  const indices: Uint32Array = new Uint32Array(corners.length);
  // A sparse selection must not allocate in proportion to the backing mesh.
  // Slot zero marks an unseen vertex in either lookup.
  const dense: Uint32Array | undefined =
    vertices <= corners.length ? new Uint32Array(vertices) : undefined;
  const sparse: Map<number, number> | undefined = dense ? undefined : new Map();
  const sources: Uint32Array = new Uint32Array(
    Math.min(vertices, corners.length),
  );
  let count: number = 0;
  for (let i: number = 0; i < corners.length; ++i) {
    const vertex: number = corners[i]!;
    let slot: number = dense ? dense[vertex]! : (sparse!.get(vertex) ?? 0);
    if (slot === 0) {
      sources[count] = vertex;
      slot = ++count;
      if (dense) dense[vertex] = slot;
      else sparse!.set(vertex, slot);
    }
    indices[i] = slot - 1;
  }
  return {
    leftChild,
    rightChild,
    first,
    span,
    order,
    indices,
    sources: sources.subarray(0, count),
  };
}

type IRayHierarchy = AutoMovieGeometrySpatialSearchOperations.IRayHierarchy;
