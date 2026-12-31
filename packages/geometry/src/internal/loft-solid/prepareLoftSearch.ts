import type { ILoftSolid } from "./ILoftSolid";
import { prepareLoftNodeSlabs } from "./prepareLoftNodeSlabs";
import { sumTriangleDipoles } from "./sumTriangleDipoles";

/** A section line needs only the grid hierarchy. Prepare distance tables at the first search. */
export function prepareLoftSearch(grid: Omit<ILoftSolid, "dipoles">): ILoftSolid {
  const build = (): Pick<ILoftSolid, "dipoles" | "areas" | "triangleCoeffs" | "nodeSlabs"> => {
    const { positions, triangles, nodes, bounds } = grid;
    const areas: Float64Array = new Float64Array(nodes.length / 2);
    const triangleCoeffs: Float64Array = new Float64Array(16 * (triangles.length / 3));
    const dipoles: Float64Array = sumTriangleDipoles(positions, triangles, nodes, areas, triangleCoeffs);
    const nodeSlabs: Float64Array | undefined = prepareLoftNodeSlabs(
      positions, triangles, nodes, bounds, dipoles, areas,
    );
    return {
      dipoles,
      areas,
      ...(nodeSlabs && { nodeSlabs }),
      triangleCoeffs,
    };
  };
  if (!grid.sections) return { ...grid, ...build() };
  let tables: ReturnType<typeof build> | undefined;
  return {
    ...grid,
    get dipoles() { return (tables ??= build()).dipoles; },
    get areas() { return (tables ??= build()).areas; },
    get triangleCoeffs() { return (tables ??= build()).triangleCoeffs; },
    get nodeSlabs() { return (tables ??= build()).nodeSlabs; },
  };
}
