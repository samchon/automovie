import { IAutoMovieRenderTargetAsset } from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";

export function renderTargetAssets(
  entries: Readonly<Record<string, string>>,
): IAutoMovieRenderTargetAsset[] {
  return Object.keys(entries)
    .sort(compareCodeUnits)
    .map((path: string): { path: string; digest: string } => ({
      path,
      digest: entries[path]!,
    }));
}
