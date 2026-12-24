
import { family } from "./family";
import { remember } from "./remember";
import type {
  IAutoMovieLoftSectionSourceFamily,
} from "../../../geometry/loft/IAutoMovieLoftSectionSourceFamily";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionSource } from "../../../geometry/loft/IAutoMovieLoftSectionSource";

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
