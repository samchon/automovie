import type { IFault } from "./IFault";
import { joinCells } from "./joinCells";

/**
 * Make one of the faults that follow each other without a gap, with the greatest miss among them.
 *
 * @param cuts Optional boundary seconds across which touching faults stay separate, so a
 *   per-stretch `certain` excess in one phase or moment span does not bleed into an adjacent one.
 * @param kind Sampled statements group consecutive failed readings by weight.
 *   Scalar curves preserve the direction of each corrective displacement.
 */
export function joinFaults(
  faults: readonly IFault[],
  cuts?: ReadonlySet<number>,
  kind: "scalar" | "sampled" = "scalar",
): IFault[] {
  const joined: IFault[] = [];
  for (const fault of faults) {
    const before: IFault | undefined = joined.at(-1);
    if (
      before === undefined ||
      // Opposite one-sided misses need separate corrections, even when
      // their projected brackets overlap. A local witness has no clock
      // reading that could stand for it or for its neighbour.
      before.worst === null || fault.worst === null ||
      before.local !== undefined || fault.local !== undefined ||
      (kind === "scalar" && Math.sign(before.remains.value) !== Math.sign(fault.remains.value)) ||
      before.interval.end < fault.interval.start ||
      (cuts !== undefined &&
        before.interval.end === fault.interval.start &&
        cuts.has(fault.interval.start)) ||
      ((before.certain ?? 0) > 0) !== ((fault.certain ?? 0) > 0)
    )
      joined.push(fault);
    else
      joined[joined.length - 1] = {
        ...(fault.weight > before.weight ? fault : before),
        interval: { start: before.interval.start, end: Math.max(before.interval.end, fault.interval.end) },
        cells: joinCells(before.cells, fault.cells),
        ...(before.certain === undefined && fault.certain === undefined ? {} : { certain: Math.max(before.certain ?? 0, fault.certain ?? 0) }),
      };
  }
  return joined;
}
