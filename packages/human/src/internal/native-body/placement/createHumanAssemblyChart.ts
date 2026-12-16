import type { IHumanTrunkChartPoint } from "../port-loop/IHumanTrunkChartPoint";
import { createHumanStraightTrunkChart } from "../port-loop/createHumanStraightTrunkChart";
import type { placeHumanAssembly } from "./placeHumanAssembly";
import { resolveHumanPlacementFrame } from "./resolveHumanPlacementFrame";

/** Project posed points into the straight trunk chart anchored to the pelvis. */
export function createHumanAssemblyChart(
  placed: ReturnType<typeof placeHumanAssembly>,
): (point: readonly number[]) => IHumanTrunkChartPoint {
  const { trunk }: typeof placed.body = placed.body;
  return createHumanStraightTrunkChart(
    resolveHumanPlacementFrame("pelvis", placed.frames),
    trunk.centres[0]!,
    trunk.centres[1]!,
    trunk.up,
  );
}
