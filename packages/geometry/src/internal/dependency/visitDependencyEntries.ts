/**
 * Inspect declared array entries without invoking getters.
 *
 * The first hole switches to the remaining own index keys, so a large sparse
 * array reports each missing run once. Ordinary array indices enumerate in
 * ascending order. A live accessor cannot declare a structural dependency.
 */
export function visitDependencyEntries<T>(
  values: readonly T[],
  visit: (value: T, index: number) => void,
  missing: (first: number, last: number) => void,
  length: number = values.length,
): void {
  let index: number = 0;
  while (index < length) {
    const entry: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(
      values,
      index,
    );
    if (entry === undefined) break;
    if ("value" in entry) visit(entry.value, index);
    else missing(index, index);
    ++index;
  }
  if (index === length) return;
  for (const key of Object.getOwnPropertyNames(values)) {
    const next: number = Number(key);
    if (
      !Number.isInteger(next) ||
      next < index ||
      next >= length ||
      String(next) !== key
    )
      continue;
    if (next > index) missing(index, next - 1);
    const entry: PropertyDescriptor = Object.getOwnPropertyDescriptor(
      values,
      key,
    )!;
    if ("value" in entry) visit(entry.value, next);
    else missing(next, next);
    index = next + 1;
  }
  if (index < length) missing(index, length - 1);
}
