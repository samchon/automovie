import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanSurface } from "../profile-loft/IHumanSurface";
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
 * @param mesh Closed skin with owned chart rows. With a drawing, pack those rows while labelling them.
 * @param openings Owners of the surface that each opening shows. The cuts of one
 *   opening can leave several.
 * @param notes Takes an entry for each opening that the skin does not have and
 *   one for the vertices without an address of their own.
 * @param openingRows Receives the final opening vertices in source order for clearance checks.
 * @returns Settled rows and candidate corner triples in the original drawing order.
 */
export function settleHumanOpeningRows(
  mesh: {
    readonly positions: ArrayLike<number>;
    readonly indices: ArrayLike<number>;
    readonly coordinates: Float64Array;
    readonly owners: readonly string[];
    readonly drawing?: Pick<IHumanSurface, "owners" | "charts" | "net" | "cutCharts">;
  },
  openings: readonly (readonly string[])[],
  notes: IAutoMovieConstructionDiagnostic[] = [],
  openingRows: number[] = [],
): { coordinates: Float64Array; incident: ArrayLike<number> } {
  const { positions, indices, owners, coordinates, drawing } = mesh;
  const numbers: number[] = owners.map(
    (name) => openings.findIndex((parts) => parts.includes(name)) + 1,
  );
  const labels = new Int32Array(coordinates.length / 3);
  const used = new Uint8Array(labels.length);
  for (let v = 0; v < labels.length; ++v) {
    const owner = drawing ? drawing.owners[v]! : coordinates[3 * v]!;
    if (drawing) {
      coordinates[3 * v] = owner;
      coordinates[3 * v + 1] = drawing.charts[2 * v]!;
      coordinates[3 * v + 2] = 2 * Math.PI * drawing.charts[2 * v + 1]!;
    }
    labels[v] = numbers[owner]!;
  }
  const near: number[] = [];
  const filled = keepHumanOpeningPatches(indices, labels, near, used, openingRows);
  // Filling a skin island may introduce triangles outside the original rings.
  const trimmed = trimHumanOpeningRims(indices, labels, filled ? undefined : near);
  let reassigned: boolean = false;
  if (filled || trimmed) {
    // Refresh incidence in drawing order during the required second pass.
    // A filled island can contain faces with no original opening corner.
    near.length = 0;
    reassigned = keepHumanOpeningPatches(indices, labels, near, used, openingRows);
  }

  const changed: Set<number> = new Set();
  // A control point left over from a cut cannot supply an opening, obstruct
  // the globe or receive an address. Only triangle corners survive trimming.
  const present = new Uint8Array(openings.length + 1);
  for (const v of openingRows) present[labels[v]!] = 1;
  if (filled || trimmed)
    for (let v = 0; v < labels.length; ++v)
      if (used[v] && labels[v] !== numbers[coordinates[3 * v]!]!) changed.add(v);
  // A shallow cut can cross a registered feature. Only use the second
  // chart if both the directed wall and the settled opening agree.
  if (changed.size && drawing?.cutCharts)
    for (const { owner, edges, occurrence } of drawing.net?.cuts ?? []) {
      if (!occurrence || !numbers[owner]) continue;
      for (const v of edges) {
        if (!changed.has(v) || labels[v] !== numbers[owner]) continue;
        const chart = drawing.cutCharts.get(v);
        if (!chart || chart[0] !== owner) continue;
        coordinates[3 * v] = owner;
        coordinates[3 * v + 1] = chart[1];
        coordinates[3 * v + 2] = 2 * Math.PI * chart[2];
        changed.delete(v);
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
  // A vertex with no address can retain its original chart despite a new
  // patch label. Rebuild this exceptional list from the actual ownership.
  if (alone.length) {
    openingRows.length = 0;
    for (let v = 0; v < labels.length; ++v)
      if (used[v] && numbers[coordinates[3 * v]!]) openingRows.push(v);
  }
  if (alone.length) notes.push({
    node: "skin",
    contract: "an address names one vertex",
    detail: `${alone.length} vertices at the openings, the first of them vertex ${alone[0]}, have no whole triangle of their new part beside them. They share the address of the nearest vertex, so what is attached there can land on either.`,
  });
  // A second fill or an unresolved address can leave a chart owner
  // outside the collected candidates. Filter the complete mesh then.
  return { coordinates, incident: reassigned || alone.length ? indices : near };
}
