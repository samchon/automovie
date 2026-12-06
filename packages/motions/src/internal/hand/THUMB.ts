import type { ISurfaceJoint } from "./ISurfaceJoint";

export const THUMB: Omit<ISurfaceJoint, "digit"> = {
  left: "leftThumbMetacarpal",
  right: "rightThumbMetacarpal",
};
