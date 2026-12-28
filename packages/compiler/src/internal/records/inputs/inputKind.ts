import type { IBrands } from "./IBrands";
import type { InputKinds } from "./InputKinds";
import { collectionKind } from "./collectionKind";

/** Check a raw value once across a comparison and the snapshot that follows a miss. */
export function inputKind(
  item: object,
  brands: IBrands | undefined,
  known: InputKinds,
): ReturnType<typeof collectionKind> {
  const prior = known.get(item);
  if (prior !== undefined) return prior;
  const kind = collectionKind(item, brands, true);
  known.set(item, kind);
  return kind;
}
