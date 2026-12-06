
import type { IFooting } from "./IFooting";

/** Read the least shared or separate supported reach of a footing. */
export function nearestWrist({ common, separate }: IFooting): number {
  return Math.min(
    common.nearest.value,
    separate === undefined
      ? Infinity
      : Math.max(separate.seated.nearest.value, separate.beside.nearest.value),
  );
}
