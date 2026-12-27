import type { DeclarationKinds } from "./DeclarationKinds";

/**
 * Salsa durability tier of a declaration kind from the session's registered kinds.
 *
 * Defaults to `0` (volatile) when the kind is unregistered or omits a tier.
 *
 * @reference [Salsa](https://github.com/salsa-rs/salsa): durability tiers for O(1)
 *   validation of unchanged asset subgraphs.
 */
export function durabilityOf(
  type: string,
  kinds: DeclarationKinds,
): 0 | 1 | 2 {
  return kinds.get(type)?.durability ?? 0;
}
