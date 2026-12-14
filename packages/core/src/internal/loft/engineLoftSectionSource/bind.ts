import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionSource,
  IAutoMovieLoftSectionSourceFamily,
} from "@automovie/interface";

import { family } from "./family";
import { remember } from "./remember";

/**
 * Bind a complete generating family to a layer as its section endpoint.
 *
 * Throws for an incomplete family.
 */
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
