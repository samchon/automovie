import { nonNegativeInteger } from "../properties/nonNegativeInteger";
import { object } from "../properties/object";

/** Check that sparse accessor storage fits inside its buffer view. */
export function validateSubViewRange(
  bufferViews: unknown[],
  viewIndex: number,
  offset: number,
  length: number,
  path: string,
): void {
  nonNegativeInteger(offset, `${path}.byteOffset`);
  const view: Record<string, unknown> = object(
    bufferViews[viewIndex],
    `bufferViews[${viewIndex}]`,
  );
  if (offset + length > (view.byteLength as number))
    throw new Error(`${path} exceeds its bufferView range.`);
}
