import { ImportFault } from "../../fault/ImportFault";
import { integerIndex } from "../properties/integerIndex";
import { object } from "../properties/object";
import { positiveInteger } from "../properties/positiveInteger";
import { ACCESSOR_COMPONENTS } from "./ACCESSOR_COMPONENTS";
import { accessorElementByteLength } from "./accessorElementByteLength";
import { validateSubViewRange } from "./validateSubViewRange";

/**
 * Admits packed sparse accessor ranges within validated views.
 *
 * Present metadata needs unsigned indices and a positive count within the
 * accessor. `readAccessor` checks the order of the indices.
 */
export function validateSparseAccessor(
  accessor: Record<string, unknown>,
  index: number,
  bufferViews: unknown[],
): void {
  if (accessor.sparse === undefined) return;
  const path: string = `accessors[${index}].sparse`;
  const sparse: Record<string, unknown> = object(accessor.sparse, path);
  positiveInteger(sparse.count, `${path}.count`);
  if ((sparse.count as number) > (accessor.count as number))
    throw new ImportFault(
      `${path}.count`,
      `It replaces ${sparse.count as number} of ${accessor.count as number} elements.`,
    );
  const indices: Record<string, unknown> = object(
    sparse.indices,
    `${path}.indices`,
  );
  const values: Record<string, unknown> = object(
    sparse.values,
    `${path}.values`,
  );
  integerIndex(
    indices.bufferView,
    bufferViews.length,
    `${path}.indices.bufferView`,
    true,
  );
  integerIndex(
    values.bufferView,
    bufferViews.length,
    `${path}.values.bufferView`,
    true,
  );
  if (
    indices.componentType !== 5121 &&
    indices.componentType !== 5123 &&
    indices.componentType !== 5125
  )
    throw new ImportFault(
      `${path}.indices.componentType`,
      "It must be unsigned byte, short or int.",
    );
  const count: number = sparse.count as number;
  validateSubViewRange(
    bufferViews,
    indices.bufferView as number,
    (indices.byteOffset as number | undefined) ?? 0,
    count * ACCESSOR_COMPONENTS.get(indices.componentType as number)!.bytes,
    `${path}.indices`,
  );
  validateSubViewRange(
    bufferViews,
    values.bufferView as number,
    (values.byteOffset as number | undefined) ?? 0,
    count *
      accessorElementByteLength(
        accessor.componentType as number,
        accessor.type as string,
      ),
    `${path}.values`,
  );
}
