import type { AutoMovieGeometryMeshReduction } from "../../geometry/mesh/AutoMovieGeometryMeshReduction";
import { QUADRIC } from "./QUADRIC";
import { compactReduced } from "./compactReduced";
import { reduceMesh } from "./reduceMesh";

/** Hold the reduction's typed scratch only while its owning phase is live. */
export function reduceMeshWithWork(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  error: number,
  work: AutoMovieGeometryMeshReduction.IWork,
): AutoMovieGeometryMeshReduction.IReduced {
  const count = positions.length / 3;
  const releases: (() => void)[] = [];
  const reserve = (bytes: number): void => {
    releases.push(work.reserve(bytes));
  };
  // At most four holds (base, scaled positions, chain, quadric). Unwind
  // earlier holds even when a caller's own release reports an error.
  function unwind(): void {
    const release = releases.pop();
    if (!release) return;
    try {
      release();
    } finally {
      unwind();
    }
  }
  const step = (amount: number): void => work.debit("operations", amount);
  const bytes = (input: ArrayLike<number>): number =>
    ArrayBuffer.isView(input) ? input.byteLength : input.length * Float64Array.BYTES_PER_ELEMENT;
  work.debit("traversed", bytes(positions) + bytes(indices));
  step(positions.length + indices.length);
  let faces: number[];
  try {
    // Source and working faces, one head per face, four index tables per
    // vertex, change counters, boundary flags, quadrics and witness weights.
    reserve(
      Int32Array.BYTES_PER_ELEMENT * (2 * indices.length + indices.length / 3 + 4 * count) +
      Uint32Array.BYTES_PER_ELEMENT * count + Uint8Array.BYTES_PER_ELEMENT * count +
      Float64Array.BYTES_PER_ELEMENT * (QUADRIC * count + 3),
    );
    faces = reduceMesh(positions, indices, error, undefined, undefined, undefined, { reserve, step });
  } finally {
    unwind();
  }
  step(count + 2 * faces.length);
  const release = work.reserve(Int32Array.BYTES_PER_ELEMENT * count);
  try {
    return compactReduced(count, faces);
  } finally {
    release();
  }
}
