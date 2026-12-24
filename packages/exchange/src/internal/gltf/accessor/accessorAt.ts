import { ImportFault } from "../../fault/ImportFault";
import { integerIndex } from "../properties/integerIndex";

/**
 * Opens the accessor that a link names.
 *
 * @param path Place of the link, for the reported reason.
 */
export function accessorAt(
  accessors: readonly unknown[],
  index: unknown,
  path: string,
): Record<string, unknown> {
  integerIndex(index, accessors.length, path, true);
  const accessor: unknown = accessors[index as number];
  if (accessor === null)
    throw new ImportFault(path, `accessors[${index as number}] cannot be read.`);
  return accessor as Record<string, unknown>;
}
