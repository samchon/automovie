/** Translate legacy VRM thumb names to the metacarpal-based joint names. */
export const VRM0_THUMB_NAMES: Readonly<Record<string, string>> = {
  leftThumbProximal: "leftThumbMetacarpal",
  leftThumbIntermediate: "leftThumbProximal",
  rightThumbProximal: "rightThumbMetacarpal",
  rightThumbIntermediate: "rightThumbProximal",
};
