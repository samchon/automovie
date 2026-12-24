import { addressHumanSkinVertices } from "./addressHumanSkinVertices";
import { keepHumanOpeningPatches } from "./keepHumanOpeningPatches";
import { trimHumanOpeningRims } from "./trimHumanOpeningRims";

/**
 * Give each opening of a closed skin one patch with a single closed rim.
 *
 * The owner of a vertex is the part that shapes it most. Where a cut leaves the
 * skin at a shallow angle, single vertices change sides. A vertex that changes
 * here takes an address of its own on its new side (`addressHumanSkinVertices`).
 *
 * @param openings Owners of the surface that each opening shows. The cuts of one
 *   opening can leave several. Each opening needs vertices.
 * @returns The `[owner, station, phase]` rows with settled owners.
 */
export function settleHumanOpenings(
  mesh: {
    readonly positions: ArrayLike<number>;
    readonly indices: ArrayLike<number>;
    readonly coordinates: Float64Array;
    readonly owners: readonly string[];
  },
  openings: readonly (readonly string[])[],
): Float64Array {
  const { positions, indices, owners } = mesh;
  const coordinates: Float64Array = mesh.coordinates.slice();
  const numbers: number[] = owners.map((name) => openings.findIndex((parts) => parts.includes(name)) + 1);
  const drawn: Int32Array = new Int32Array(coordinates.length / 3);
  for (let v = 0; v < drawn.length; ++v) drawn[v] = numbers[coordinates[3 * v]!]!;
  const labels: Int32Array = drawn.slice();
  keepHumanOpeningPatches(indices, labels);
  trimHumanOpeningRims(indices, labels);
  keepHumanOpeningPatches(indices, labels);

  const changed: Set<number> = new Set();
  const present: Set<number> = new Set();
  for (let v = 0; v < labels.length; ++v) {
    present.add(labels[v]!);
    if (labels[v] !== drawn[v]) changed.add(v);
  }
  openings.forEach((parts, i) => {
    if (!present.has(i + 1)) throw new RangeError(`The skin has no opening: ${parts.join(", ")}`);
  });
  addressHumanSkinVertices({ positions, indices }, labels, changed, coordinates);
  return coordinates;
}
