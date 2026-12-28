import type { PartMeasure } from "./PartMeasure";

/**
 * All the sizes that a thing reads. One that neither its author nor its reference gives stays a
 * named dimension, which the use of the part binds or the compiler tells as missing.
 *
 * @param names The sizes that it reads.
 * @param given Those that are given.
 */
export function awaited<Name extends string>(
  names: readonly Name[],
  given: Readonly<Partial<Record<Name, PartMeasure>>>,
): Readonly<Record<Name, PartMeasure>> {
  const size: Partial<Record<Name, PartMeasure>> = { ...given };
  for (const name of names) size[name] ??= { dimension: name };
  return size as Record<Name, PartMeasure>;
}
