import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftSolid } from "../loft-solid/ILoftSolid";
import type { ILoftChart } from "./ILoftChart";
import type { ILoftStand } from "./ILoftStand";
import { measureLoftRows } from "./measureLoftRows";
import { prepareLoftChart } from "./prepareLoftChart";

/** Build stands from already-collected part occurrences, sharing chart, row lengths, and face-to-cell tables per solid. */
export function listLoftStandsFromParts(
  parts: readonly ILoftComposition.IPart[],
): ILoftStand[] {
  const charts: Map<
    ILoftSolid,
    Pick<ILoftStand, "chart" | "rows" | "faceCells">
  > = new Map();
  const stands: ILoftStand[] = new Array<ILoftStand>(parts.length);
  for (let i: number = 0; i < parts.length; ++i) {
    const part: ILoftComposition.IPart = parts[i]!;
    let prepared = charts.get(part.solid);
    if (!prepared) {
      const chart: ILoftChart = prepareLoftChart(part.solid);
      const faceCells: Int32Array = new Int32Array(part.solid.triangles.length / 3);
      const { faces } = chart;
      for (let at: number = 0; at < faces.length; ++at) {
        const face: number = faces[at]!;
        if (face >= 0) faceCells[face] = at >> 1;
      }
      prepared = { chart, rows: measureLoftRows(chart), faceCells };
      charts.set(part.solid, prepared);
    }
    stands[i] = { part, ...prepared };
  }
  return stands;
}

/** Chart every part of a composition, in the order in which a contoured mesh counts its owners. */
export function listLoftStands(tree: ILoftComposition): ILoftStand[] {
  const parts: ILoftComposition.IPart[] = [];
  (function visit(node: ILoftComposition): void {
    if (node.type !== "part") {
      for (let i: number = 0; i < node.children.length; ++i)
        visit(node.children[i]!);
      return;
    }
    parts.push(node);
  })(tree);
  return listLoftStandsFromParts(parts);
}
