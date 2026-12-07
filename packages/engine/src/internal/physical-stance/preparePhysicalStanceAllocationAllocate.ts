import type { AutoMovieEnginePhysicalStanceAllocation } from "../../physics/AutoMovieEnginePhysicalStanceAllocation";
import { allocatePhysicalStanceAllocationOn } from "./allocatePhysicalStanceAllocationOn";
import { preparePhysicalStanceSupportClip } from "./preparePhysicalStanceSupportClip";

export function preparePhysicalStanceAllocationAllocate(): (input: AutoMovieEnginePhysicalStanceAllocation.IAllocateInput) => AutoMovieEnginePhysicalStanceAllocation.IAllocateResult {
  const clip: ReturnType<typeof preparePhysicalStanceSupportClip> =
    preparePhysicalStanceSupportClip();
  return (input: AutoMovieEnginePhysicalStanceAllocation.IAllocateInput): AutoMovieEnginePhysicalStanceAllocation.IAllocateResult => allocatePhysicalStanceAllocationOn(
    clip,
    input,
  );
}
