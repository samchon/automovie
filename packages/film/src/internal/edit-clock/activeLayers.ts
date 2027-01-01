import type { IEdit } from "./IEdit";
import type { ILayerSpan } from "./ILayerSpan";
import type { IRatio } from "./IRatio";

/** List the clips above the entries at one time or left limit, from the bottom to the top. */
export function activeLayers(
  edit: Pick<IEdit, "layers" | "layerRuns" | "layerMinStart" | "layerMaxEnd" | "layerSpans">,
  time: IRatio,
  left: boolean,
): ILayerSpan[] {
  const { layers, layerRuns, layerMinStart, layerMaxEnd, layerSpans } = edit;
  if (layers.length === 0) return [];
  function past(edge: IRatio): boolean {
    const sample: bigint = time.n * edge.d;
    const boundary: bigint = edge.n * time.d;
    return left ? sample > boundary : sample >= boundary;
  }
  if (layerRuns === undefined) {
    return layers.filter(
      ({ start, end }: ILayerSpan): boolean => past(start) && !past(end),
    );
  }
  if (layerRuns.length === 0) return [];
  if (layerMaxEnd !== undefined && past(layerMaxEnd)) return [];
  if (layerMinStart !== undefined && !past(layerMinStart)) return [];
  // Reject internal gaps across all layer runs in O(log U) before probing individual runs.
  if (layerSpans !== undefined) {
    let slo: number = 0;
    let shi: number = layerSpans.length;
    while (slo < shi) {
      const smid: number = (slo + shi) >> 1;
      if (past(layerSpans[smid]![1])) slo = smid + 1;
      else shi = smid;
    }
    if (slo >= layerSpans.length || !past(layerSpans[slo]![0])) return [];
  }
  const active: ILayerSpan[] = [];
  for (let r: number = 0; r < layerRuns.length; ++r) {
    const run: readonly ILayerSpan[] = layerRuns[r]!;
    let lo: number = 0;
    let hi: number = run.length;
    while (lo < hi) {
      const mid: number = (lo + hi) >> 1;
      if (past(run[mid]!.end)) lo = mid + 1;
      else hi = mid;
    }
    if (lo < run.length) {
      const candidate: ILayerSpan = run[lo]!;
      // The lower bound already found the first end that is not past.
      if (past(candidate.start)) active.push(candidate);
    }
  }
  return active;
}
