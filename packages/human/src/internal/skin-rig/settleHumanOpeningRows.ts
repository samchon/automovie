import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { addressHumanSkinVertices } from "./addressHumanSkinVertices";
import { keepHumanOpeningPatches } from "./keepHumanOpeningPatches";
import { trimHumanOpeningRims } from "./trimHumanOpeningRims";

/**
 * Settle fresh registration rows and supply triangles for clearance.
 *
 * The owner of a vertex is the part that shapes it most. Where a cut leaves the
 * skin at a shallow angle, single vertices change sides. A vertex that changes
 * here takes an address of its own on its new side (`addressHumanSkinVertices`).
 *
 * @param mesh Closed skin with newly packed chart rows, consumed in place.
 * @param openings Owners of the surface that each opening shows. The cuts of one
 *   opening can leave several.
 * @param notes Takes an entry for each opening that the skin does not have and
 *   one for the vertices without an address of their own.
 * @returns Settled rows and candidate corner triples in the original drawing order.
 */
export function settleHumanOpeningRows(
  mesh: {
    readonly positions: ArrayLike<number>;
    readonly indices: ArrayLike<number>;
    readonly coordinates: Float64Array;
    readonly owners: readonly string[];
  },
  openings: readonly (readonly string[])[],
  notes: IAutoMovieConstructionDiagnostic[] = [],
): { coordinates: Float64Array; incident: ArrayLike<number> } {
  const { positions, indices, owners, coordinates } = mesh;
  const numbers: number[] = owners.map(
    (name) => openings.findIndex((parts) => parts.includes(name)) + 1,
  );
  const labels = new Int32Array(coordinates.length / 3);
  const present = new Uint8Array(openings.length + 1);
  for (let v = 0; v < labels.length; ++v) {
    const label = numbers[coordinates[3 * v]!]!;
    labels[v] = label;
    present[label] = 1;
  }
  const near: number[] = [];
  const filled = keepHumanOpeningPatches(indices, labels, near);
  // Filling a skin island may introduce triangles outside the original rings.
  const trimmed = trimHumanOpeningRims(indices, labels, filled ? undefined : near);
  let reassigned: boolean = false;
  if (filled || trimmed) {
    // Refresh incidence in drawing order during the required second pass.
    // A filled island can contain faces with no original opening corner.
    near.length = 0;
    reassigned = keepHumanOpeningPatches(indices, labels, near);
  }

  const changed: Set<number> = new Set();
  if (filled || trimmed) {
    // Chart owners still hold the original labels until the address pass.
    present.fill(0);
    for (let v = 0; v < labels.length; ++v) {
      const label = labels[v]!;
      present[label] = 1;
      if (label !== numbers[coordinates[3 * v]!]!) changed.add(v);
    }
  }
  openings.forEach((parts, i) => {
    if (!present[i + 1]) notes.push({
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
  // A second fill or an unresolved address can leave a chart owner
  // outside the collected candidates. Filter the complete mesh then.
  return { coordinates, incident: reassigned || alone.length ? indices : near };
}
