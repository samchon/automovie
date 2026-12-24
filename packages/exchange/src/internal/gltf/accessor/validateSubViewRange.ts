import { ImportFault } from "../../fault/ImportFault";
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
  if (bufferViews[viewIndex] === null)
    throw new ImportFault(path, `bufferViews[${viewIndex}] has no bytes.`);
  const view: Record<string, unknown> = object(
    bufferViews[viewIndex],
    `bufferViews[${viewIndex}]`,
  );
  if (offset + length > (view.byteLength as number))
    throw new ImportFault(path, "It ends past its buffer view.");
}
