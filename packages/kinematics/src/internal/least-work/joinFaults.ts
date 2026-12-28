import type { IFault } from "./IFault";

/**
 * Make one of the faults that follow each other without a gap, with the greatest miss among them.
 *
 * Consecutive mergeable runs are grouped first and merged into a single cell buffer per run in
 * linear time rather than copying accumulated cells on every step.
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
  let runStart: number = 0;
  while (runStart < faults.length) {
    const first: IFault = faults[runStart]!;
    let endTime: number = first.interval.end;
    let best: IFault = first;
    let hasCertain: boolean = first.certain !== undefined;
    let certain: number = first.certain ?? 0;
    let minCell: number = first.cells.first;
    let maxCellEnd: number = first.cells.first + first.cells.weights.length;
    let runEnd: number = runStart + 1;
    while (runEnd < faults.length) {
      const fault: IFault = faults[runEnd]!;
      // Opposite one-sided misses need separate corrections, even when
      // their projected brackets overlap. A local witness has no clock
      // reading that could stand for it or for its neighbour.
      if (
        best.worst === null ||
        fault.worst === null ||
        best.local !== undefined ||
        fault.local !== undefined ||
        (kind === "scalar" && Math.sign(best.remains.value) !== Math.sign(fault.remains.value)) ||
        endTime < fault.interval.start ||
        (cuts !== undefined &&
          endTime === fault.interval.start &&
          cuts.has(fault.interval.start)) ||
        ((hasCertain ? certain : 0) > 0) !== ((fault.certain ?? 0) > 0)
      )
        break;
      if (fault.weight > best.weight) best = fault;
      if (fault.interval.end > endTime) endTime = fault.interval.end;
      if (fault.certain !== undefined) {
        hasCertain = true;
        if (fault.certain > certain) certain = fault.certain;
      }
      if (fault.cells.first < minCell) minCell = fault.cells.first;
      const cellEnd: number = fault.cells.first + fault.cells.weights.length;
      if (cellEnd > maxCellEnd) maxCellEnd = cellEnd;
      ++runEnd;
    }
    if (runEnd === runStart + 1) {
      joined.push(first);
    } else {
      const weights: Float64Array = new Float64Array(maxCellEnd - minCell);
      for (let i: number = runStart; i < runEnd; ++i) {
        const { first: cellFirst, weights: src } = faults[i]!.cells;
        const offset: number = cellFirst - minCell;
        for (let j: number = 0; j < src.length; ++j) {
          const w: number = src[j]!;
          if (w > weights[offset + j]!) weights[offset + j] = w;
        }
      }
      joined.push({
        ...best,
        interval: { start: first.interval.start, end: endTime },
        cells: { first: minCell, weights },
        ...(hasCertain ? { certain } : {}),
      });
    }
    runStart = runEnd;
  }
  return joined;
}
