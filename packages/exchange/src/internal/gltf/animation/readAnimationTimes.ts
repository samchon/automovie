import { ImportFault } from "../../fault/ImportFault";
import type { IAccessorSource } from "../accessor/IAccessorSource";
import { accessorAt } from "../accessor/accessorAt";
import { readAccessor } from "../accessor/readAccessor";
import { object } from "../properties/object";
import { findUnorderedGltfKeyframe } from "./findUnorderedGltfKeyframe";

/** Reads one sampler's key times, a strictly increasing clock from zero on. */
export function readAnimationTimes(
  source: IAccessorSource,
  index: unknown,
  path: string,
): number[] {
  const accessor: Record<string, unknown> = accessorAt(
    source.accessors,
    index,
    path,
  );
  if (accessor.type !== "SCALAR" || accessor.componentType !== 5126 || accessor.normalized === true)
    throw new ImportFault(path, "Key times must be a float SCALAR accessor.");
  // Without a buffer view every key that sparse storage leaves out is zero, and
  // a clock holds one zero at most. The count is checked before it is allocated.
  const stored: number =
    accessor.bufferView !== undefined
      ? Infinity
      : accessor.sparse === undefined
        ? 0
        : (object(accessor.sparse, path).count as number);
  const times: number[] | null =
    (accessor.count as number) > stored + 1
      ? null
      : Array.from(readAccessor(source, index as number));
  if (times === null || findUnorderedGltfKeyframe(times) !== -1)
    throw new ImportFault(
      path,
      "The key times are not all at or after zero and each later than the one before.",
    );
  return times;
}
