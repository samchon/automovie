import type { IMotionKeySourcePaths } from "../prepareMotionKeySegments";

export const paths: IMotionKeySourcePaths = {
  value: (k: number): string => `keys[${k}].value`,
  interpolation: (k: number): string => `keys[${k}]`,
};
