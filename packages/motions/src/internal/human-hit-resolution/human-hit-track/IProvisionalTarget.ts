import { prepareHumanCollidersDistance } from "../../collider-distance/prepareHumanCollidersDistance";
import { prepareHumanPerformanceBones } from "../../human-performance-reading/prepareHumanPerformanceBones";

export interface IProvisionalTarget {
  readonly bones: ReturnType<typeof prepareHumanPerformanceBones>;
  readonly distanceOf: ReturnType<typeof prepareHumanCollidersDistance>;
}
