import type { AutoMovieCorePhysicalStanceAllocation } from "../../physics/solver/AutoMovieCorePhysicalStanceAllocation";
import { allocatePhysicalStanceAllocationOn } from "./allocatePhysicalStanceAllocationOn";
import { preparePhysicalStanceSupportClip } from "./preparePhysicalStanceSupportClip";

export function preparePhysicalStanceAllocationAllocate(): (
  input: AutoMovieCorePhysicalStanceAllocation.IAllocateInput,
) => AutoMovieCorePhysicalStanceAllocation.IAllocateResult {
  const clip: ReturnType<typeof preparePhysicalStanceSupportClip> =
    preparePhysicalStanceSupportClip();
  return (
    input: AutoMovieCorePhysicalStanceAllocation.IAllocateInput,
  ): AutoMovieCorePhysicalStanceAllocation.IAllocateResult => allocatePhysicalStanceAllocationOn(
    clip,
    input,
  );
}
