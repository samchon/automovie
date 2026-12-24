import { isPoint } from "../capture-inspection/isPoint";
import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";

/**
 * Check a stored trail's channels by one rule: each has an id of its own, a
 * label, a unit, a known way its values are written and one value or none for
 * each of the trail's times. What a channel measures is its owner's.
 */
export function isTrailChannels(
  value: unknown,
  times: readonly unknown[],
): boolean {
  if (!Array.isArray(value)) return false;
  const ids: Set<string> = new Set();
  return value.every((item: unknown): boolean => {
    const channel: ICaptureRecordFields | null = readCaptureRecordFields(item);
    if (
      channel === null ||
      typeof channel.id !== "string" ||
      channel.id.trim() === "" ||
      ids.has(channel.id) ||
      typeof channel.type !== "string" ||
      typeof channel.label !== "string" ||
      typeof channel.unit !== "string" ||
      (channel.resolution !== undefined &&
        !(typeof channel.resolution === "number" && channel.resolution > 0)) ||
      (channel.type === "vector" &&
        channel.space !== "world" &&
        channel.space !== "local") ||
      (channel.invalid !== undefined &&
        !(
          Array.isArray(channel.invalid) &&
          channel.invalid.every((second: unknown): boolean =>
            times.includes(second),
          )
        ))
    )
      return false;
    ids.add(channel.id);
    const admits: ((entry: unknown) => boolean) | undefined = VALUES.get(
      channel.type,
    );
    return (
      admits !== undefined &&
      Array.isArray(channel.values) &&
      channel.values.length === times.length &&
      channel.values.every(
        (entry: unknown): boolean => entry === null || admits(entry),
      )
    );
  });
}

/** How a value of each type is written. */
const VALUES: ReadonlyMap<string, (value: unknown) => boolean> = new Map([
  ["scalar", (value: unknown): boolean => typeof value === "number"],
  ["text", (value: unknown): boolean => typeof value === "string"],
  ["vector", isPoint],
  [
    "frame",
    (value: unknown): boolean => {
      const place: ICaptureRecordFields | null = readCaptureRecordFields(value);
      return (
        place !== null &&
        isPoint(place.position) &&
        isPoint(place.rotation) &&
        typeof readCaptureRecordFields(place.rotation)?.w === "number"
      );
    },
  ],
]);
