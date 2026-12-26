import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftSolid } from "../loft-solid/ILoftSolid";
import type { ILoftChart } from "./ILoftChart";
import type { ILoftStand } from "./ILoftStand";
import { prepareLoftChart } from "./prepareLoftChart";

/** Chart every part of a composition, in the order in which a contoured mesh counts its owners. */
export function listLoftStands(tree: ILoftComposition): ILoftStand[] {
  const charts: Map<ILoftSolid, ILoftChart> = new Map();
  const stands: ILoftStand[] = [];
  (function visit(node: ILoftComposition): void {
    if (node.type !== "part") return node.children.forEach(visit);
    const chart: ILoftChart = charts.get(node.solid) ?? prepareLoftChart(node.solid);
    charts.set(node.solid, chart);
    stands.push({ part: node, chart });
  })(tree);
  return stands;
}
