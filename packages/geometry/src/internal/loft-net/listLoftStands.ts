import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftSolid } from "../loft-solid/ILoftSolid";
import type { ILoftChart } from "./ILoftChart";
import type { ILoftStand } from "./ILoftStand";
import { measureLoftRows } from "./measureLoftRows";
import { prepareLoftChart } from "./prepareLoftChart";

/** Chart every part of a composition, in the order in which a contoured mesh counts its owners. */
export function listLoftStands(tree: ILoftComposition): ILoftStand[] {
  const charts: Map<ILoftSolid, Pick<ILoftStand, "chart" | "rows">> = new Map();
  const stands: ILoftStand[] = [];
  (function visit(node: ILoftComposition): void {
    if (node.type !== "part") return node.children.forEach(visit);
    let prepared = charts.get(node.solid);
    if (!prepared) {
      const chart: ILoftChart = prepareLoftChart(node.solid);
      prepared = { chart, rows: measureLoftRows(chart) };
      charts.set(node.solid, prepared);
    }
    stands.push({ part: node, ...prepared });
  })(tree);
  return stands;
}
