import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { humanRimPartners } from "./humanRimPartners";

type Cell = readonly [number, number, number, number];

/**
 * Keep the physical rows of the closed fissure separate through the
 * turn into the slit. The two quads beside a commissure share the inner
 * corner. A diagonal towards the outer corner puts coincident triangles
 * across both sheets. Set the diagonal before the guide is projected.
 */
export function orientHumanContactCorners(
  boundaries: Readonly<Record<string, Int32Array>>,
  cells: ReadonlyMap<number, Cell>,
  triangles: Uint32Array,
  notes: IAutoMovieConstructionDiagnostic[],
  rims = humanRimPartners(boundaries, notes),
): void {
  const a = rims.lip?.[0], c = rims.slit?.[0];
  if (!a && !c) return;
  if (!a || !c || a.length !== c.length) {
    notes.push({
      node: "lipSlit", contract: "two ordered physical margins with only their corners shared",
      detail: `Unmatched lip and slit courses of lengths ${a?.length ?? 0} and ${c?.length ?? 0}.`,
    });
    return;
  }
  const corners = new Map([[a[0]!, c[0]!], [a.at(-1)!, c.at(-1)!]]);
  for (const [face, cell] of cells) {
    const outer = cell.find((id) => corners.has(id));
    if (outer === undefined) continue;
    const index = cell.indexOf(corners.get(outer)!);
    if (index === -1) continue;
    const [p, q, r, s] = cell;
    triangles.set(index % 2 ? [p, q, s, q, r, s] : [p, q, r, p, r, s], 3 * face);
  }
}
