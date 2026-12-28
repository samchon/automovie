import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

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
 *   opening can leave several.
 * @param notes Takes an entry for each opening that the skin does not have and
 *   one for the vertices without an address of their own.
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
  notes: IAutoMovieConstructionDiagnostic[] = [],
): Float64Array {
  const { positions, indices, owners } = mesh;
  const coordinates: Float64Array = mesh.coordinates.slice();
  const numbers: number[] = owners.map(
    (name) => openings.findIndex((parts) => parts.includes(name)) + 1,
  );
  const drawn: Int32Array = new Int32Array(coordinates.length / 3);
  for (let v = 0; v < drawn.length; ++v)
    drawn[v] = numbers[coordinates[3 *
    v]!]!;
  const labels: Int32Array = drawn.slice();
  const near: number[] = [];
  const filled = keepHumanOpeningPatches(indices, labels, near);
  // Filling a skin island may introduce triangles outside the original rings.
  const trimmed = trimHumanOpeningRims(indices, labels, filled ? undefined : near);
  if (filled || trimmed) keepHumanOpeningPatches(indices, labels);

  const changed: Set<number> = new Set();
  const present: Set<number> = new Set();
  for (let v = 0; v < labels.length; ++v) {
    present.add(labels[v]!);
    if (labels[v] !== drawn[v]) changed.add(v);
  }
  openings.forEach((parts, i) => {
    if (!present.has(i + 1)) notes.push({
      node: parts[0]!,
      contract: "the skin has each of its openings",
      detail: `No vertex of the skin belongs to ${parts.join(" or ")}. The skin is drawn closed there.`,
    });
  });
  const alone: number[] = addressHumanSkinVertices(
    { positions, indices, stations: "rows" },
    labels,
    changed,
    coordinates,
  );
  if (alone.length) notes.push({
    node: "skin",
    contract: "an address names one vertex",
    detail: `${alone.length} vertices at the openings, the first of them vertex ${alone[0]}, have no whole triangle of their new part beside them. They share the address of the nearest vertex, so what is attached there can land on either.`,
  });
  return coordinates;
}
