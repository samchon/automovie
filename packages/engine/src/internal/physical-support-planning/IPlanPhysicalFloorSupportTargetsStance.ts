import type {
  preparePhysicalFloorChainFit,
} from "../physical-balance/preparePhysicalFloorChainFit";
import type {
  IPlanPhysicalFloorSupportTargetsLimb,
} from "./IPlanPhysicalFloorSupportTargetsLimb";

export interface IPlanPhysicalFloorSupportTargetsStance {
  entry: IPlanPhysicalFloorSupportTargetsLimb;
  height: number | undefined;
  plane: number;
  fit: ReturnType<typeof preparePhysicalFloorChainFit>;
}
