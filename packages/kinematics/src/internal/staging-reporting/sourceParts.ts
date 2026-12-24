import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { holdsAt } from "../staged-motion/holdsAt";
import type { ISourcePart } from "./ISourcePart";

/** One measure whose reading changes over time, such as one that is seen from what bears a body. */
export function sourceParts(parts: readonly ISourcePart[]): IMeasureSource {
  const [first] = parts;
  const last: ISourcePart = parts.at(-1)!;
  if (parts.length === 1) return first!.source;
  return {
    unit: first!.source.unit,
    cuts: parts.flatMap(({ interval: { start, end }, source }) => [
      start,
      end,
      ...source.cuts,
    ]),
    enclose: (start, end, before) => {
      const { source } = parts.find(({ interval }) => interval.start <= start && start < interval.end) ?? last;
      return source.enclose(start, end, before);
    },
    read: (second, side) =>
      (parts.find(({ interval }) => holdsAt(interval, second, side)) ?? (side === "right" ? last : first!)).source.read(
        second,
        side,
      ),
  };
}
