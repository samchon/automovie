import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalIcpPlanner } from "../../physics/AutoMovieEnginePhysicalIcpPlanner";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { cubicPhysicalDisturbanceForm } from "./cubicPhysicalDisturbanceForm";

export function segmentedPhysicalDisturbanceForm(
  start: number,
  plan: AutoMovieEnginePhysicalIcpPlanner.ISinglePlan,
): AutoMovieEnginePhysicalDisturbanceForm.IReference {
  const s = plan.segments;
  const w = s.world;
  return [
    {
      kind: "exp",
      start,
      q: w.initialCmp,
      r: addPhysicalDisturbanceForm(w.initialIcp, w.initialCmp, -1),
    },
    ...cubicPhysicalDisturbanceForm(
      start + s.startOfSpline,
      s.endOfSpline - s.startOfSpline,
      w.start,
      w.end,
    ).slice(0, 1),
    {
      kind: "exp",
      start: start + s.endOfSpline,
      q: w.finalCmp,
      r: addPhysicalDisturbanceForm(w.end.position, w.finalCmp, -1),
    },
  ];
}
