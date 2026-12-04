import type { IAutoMovieLoftChain, IAutoMovieLoftSectionSourceBinding } from "@automovie/interface";

/*
 * Snapshot actual compatibility values; no missing physical jet is invented
 * here.
 */
export function remember(
  layer: IAutoMovieLoftChain.ILayer,
  unavailable: string | null,
): IAutoMovieLoftSectionSourceBinding {
  return {
    station: layer.y,
    value: [...layer.coefficients],
    slope: [...layer.slopes],
    curvature: layer.curvatures === undefined ? null : [...layer.curvatures],
    unavailable,
  };
}
