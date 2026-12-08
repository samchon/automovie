import type { ISurfaceJoint } from "./ISurfaceJoint";

export const LITTLE: Omit<ISurfaceJoint, "digit"> = {
  left: "leftLittleProximal",
  right: "rightLittleProximal",
};
