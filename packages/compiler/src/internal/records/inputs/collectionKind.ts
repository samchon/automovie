import type { IBrands } from "./IBrands";
import { slotKind } from "./slotKind";

type Kind = "map" | "set" | "buffer" | "shared" | null;

/**
 * Read internal collection and buffer slots without host built-ins, even when a value has
 * no prototype or a shadowed field of its own. Uses caller-injected brand checks when
 * supplied so plain records need not throw intrinsic getters, and caches immutable slot
 * classifications when no host brands are supplied.
 *
 * @param distinguishShared A declaration may copy an ordinary buffer but must refuse shared storage.
 */
export function collectionKind(
  item: object,
  brands?: IBrands,
  distinguishShared = false,
): Kind {
  const { kind } = slotKind(item, brands, false, false);
  if (kind === "none") return null;
  if (kind === "shared") return distinguishShared ? "shared" : "buffer";
  return kind;
}
