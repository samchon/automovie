import type { ISurfaceJoint } from "./ISurfaceJoint";

export const MIDDLE: Omit<ISurfaceJoint, "digit"> = {
  left: "leftMiddleProximal",
  right: "rightMiddleProximal",
};
