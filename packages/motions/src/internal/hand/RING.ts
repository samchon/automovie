import type { ISurfaceJoint } from "./ISurfaceJoint";

export const RING: Omit<ISurfaceJoint, "digit"> = {
  left: "leftRingProximal",
  right: "rightRingProximal",
};
