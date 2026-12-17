import type { IMotionKeySourcePaths } from "../prepareMotionKeySegments";

/** Source paths of a key's value and interpolation. */
export const paths: IMotionKeySourcePaths = {
  value: (k: number): string => `keys[${k}].value`,
  interpolation: (k: number): string => `keys[${k}]`,
};
