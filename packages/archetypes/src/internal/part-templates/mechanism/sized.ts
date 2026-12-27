import type { PartMeasure } from "./PartMeasure";

/**
 * The sizes of a thing: what its author states, and its published reference for the rest.
 *
 * @param reference The published sizes.
 * @param stated What the author states over them. A name that is `undefined` is not stated.
 */
export function sized<Name extends string>(
  reference: Readonly<Partial<Record<Name, PartMeasure>>>,
  stated: Readonly<Partial<Record<Name, PartMeasure>>>,
): Readonly<Record<Name, PartMeasure>> {
  const size: Partial<Record<Name, PartMeasure>> = { ...reference };
  for (const name of Object.keys(stated) as Name[])
    if (stated[name] !== undefined) size[name] = stated[name];
  return size as Record<Name, PartMeasure>;
}
