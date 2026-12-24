import type { IAccessorSource } from "../accessor/IAccessorSource";
import { readAccessor } from "../accessor/readAccessor";
import { object } from "../properties/object";
import { findUnorderedGltfKeyframe } from "./findUnorderedGltfKeyframe";

/** Reads one sampler's key times, a strictly increasing clock from zero on. */
export function readAnimationTimes(
  source: IAccessorSource,
  index: number,
  path: string,
): number[] {
  const accessor: Record<string, unknown> = object(
    source.accessors[index],
    `accessors[${index}]`,
  );
  if (accessor.type !== "SCALAR" || accessor.componentType !== 5126)
    throw new Error(`${path} must be a float SCALAR accessor.`);
  // Without a buffer view every key that sparse storage leaves out is zero, and
  // a clock holds one zero at most. The count is checked before it is allocated.
  const stored: number =
    accessor.bufferView !== undefined
      ? Infinity
      : accessor.sparse === undefined
        ? 0
        : (object(accessor.sparse, `accessors[${index}].sparse`).count as number);
  const times: number[] | null =
    (accessor.count as number) > stored + 1
      ? null
      : Array.from(readAccessor(source, index));
  if (times === null || findUnorderedGltfKeyframe(times) !== -1)
    throw new Error(
      `${path} keyframe times must be non-negative and strictly increasing.`,
    );
  return times;
}
