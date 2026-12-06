import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { interpolatePhysicalIcpPlannerTools } from "./interpolatePhysicalIcpPlannerTools";

export function cornerPhysicalIcpPlannerToolsPoints(input: AutoMovieEnginePhysicalIcpPlannerTools.ICornerPointsInput): AutoMovieEnginePhysicalIcpPlannerTools.ICornerPointsResult {
  const entries: (AutoMovieEnginePhysicalIcpPlannerTools.IFloor | undefined)[] = new Array<AutoMovieEnginePhysicalIcpPlannerTools.IFloor | undefined>(
    input.count,
  );
  const exits: (AutoMovieEnginePhysicalIcpPlannerTools.IFloor | undefined)[] = new Array<AutoMovieEnginePhysicalIcpPlannerTools.IFloor | undefined>(
    input.count,
  );
  let next: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = input.entries[input.count]!;
  for (let i: number = input.count - 1; i >= 0; i--) {
    const swing: number | undefined = input.swings[i];
    if (swing === undefined) {
      next = input.entries[i]!;
      exits[i] = undefined;
      entries[i] = undefined;
      continue;
    }
    const split: number = input.swingSplits[i]!;
    const onEntry: number =
      swing * split + input.transfers[i]! * (1.0 - input.transferSplits[i]!);
    const onExit: number =
      swing * (1.0 - split) +
      input.transfers[i + 1]! * input.transferSplits[i + 1]!;
    exits[i] = interpolatePhysicalIcpPlannerTools(
      input.exits[i]!,
      next,
      Math.exp(-input.omega * onExit),
    );
    entries[i] = interpolatePhysicalIcpPlannerTools(
      input.entries[i]!,
      exits[i]!,
      Math.exp(-input.omega * onEntry),
    );
    next = entries[i]!;
  }
  return { entries, exits };
}
