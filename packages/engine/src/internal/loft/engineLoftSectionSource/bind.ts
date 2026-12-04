import type { IAutoMovieLoftChain, IAutoMovieLoftSectionSource, IAutoMovieLoftSectionSourceFamily } from "@automovie/interface";

import { remember } from "./remember";
import { family } from "./family";

export function bind(
  layer: IAutoMovieLoftChain.ILayer,
  field: IAutoMovieLoftSectionSourceFamily,
): IAutoMovieLoftSectionSource.IEndpoint {
  if (!family(field))
    throw new Error(
      "A native boundary needs an actual complete generating family.",
    );
  return {
    kind: "endpoint",
    field: structuredClone(field),
    snapshot: structuredClone(field),
    binding: remember(layer, null),
  };
}
