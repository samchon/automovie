import type { IEdit } from "./IEdit";
import type { ILayerSpan } from "./ILayerSpan";
import type { IRatio } from "./IRatio";

/** List the clips above the entries at one time or left limit, from the bottom to the top. */
export function activeLayers(
  edit: Pick<IEdit, "layers" | "layerRuns">,
  time: IRatio,
  left: boolean,
): ILayerSpan[] {
  const { layers, layerRuns } = edit;
  if (layers.length === 0) return [];
  function past(edge: IRatio): boolean {
    const difference: bigint = time.n * edge.d - edge.n * time.d;
    return left ? difference > 0n : difference >= 0n;
  }
  if (layerRuns === undefined) {
    return layers.filter(
      ({ start, end }: ILayerSpan): boolean => past(start) && !past(end),
    );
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
      if (past(candidate.start) && !past(candidate.end)) active.push(candidate);
    }
  }
  return active;
}
