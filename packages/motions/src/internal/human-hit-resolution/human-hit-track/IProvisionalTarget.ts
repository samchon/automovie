import { prepareHumanCollidersDistance } from "../../collider-distance/prepareHumanCollidersDistance";
import { prepareHumanPerformanceBones } from "../../human-performance-reading/prepareHumanPerformanceBones";

/** A target body's bones and collider distance reader before contact. */
export interface IProvisionalTarget {
  readonly bones: ReturnType<typeof prepareHumanPerformanceBones>;
  readonly distanceOf: ReturnType<typeof prepareHumanCollidersDistance>;
}
