import type { IEdit } from "./IEdit";
import type { ILayerSpan } from "./ILayerSpan";
import type { IRatio } from "./IRatio";

const LAYER_RUNS: WeakMap<
  readonly ILayerSpan[],
  readonly (readonly ILayerSpan[])[]
> = new WeakMap();

/** Partition `layers` into contiguous non-overlapping monotone runs, preserving order. */
function runsOf(
  layers: readonly ILayerSpan[],
): readonly (readonly ILayerSpan[])[] {
  let cached: readonly (readonly ILayerSpan[])[] | undefined =
    LAYER_RUNS.get(layers);
  if (cached !== undefined) return cached;
  const runs: ILayerSpan[][] = [];
  let current: ILayerSpan[] | null = null;
  let prevEnd: IRatio | null = null;
  for (let i: number = 0; i < layers.length; ++i) {
    const span: ILayerSpan = layers[i]!;
    const valid: boolean = span.start.n * span.end.d < span.end.n * span.start.d;
    if (
      valid &&
      current !== null &&
      prevEnd !== null &&
      prevEnd.n * span.start.d <= span.start.n * prevEnd.d
    ) {
      current.push(span);
      prevEnd = span.end;
    } else if (valid) {
      current = [span];
      runs.push(current);
      prevEnd = span.end;
    } else {
      current = null;
      prevEnd = null;
    }
  }
  cached = runs;
  LAYER_RUNS.set(layers, cached);
  return cached;
}

/** List the clips above the entries at one time or left limit, from the bottom to the top. */
export function activeLayers(
  edit: Pick<IEdit, "layers">,
  time: IRatio,
  left: boolean,
): ILayerSpan[] {
  const { layers } = edit;
  if (layers.length === 0) return [];
  function past(edge: IRatio): boolean {
    const difference: bigint = time.n * edge.d - edge.n * time.d;
    return left ? difference > 0n : difference >= 0n;
  }
  const runs: readonly (readonly ILayerSpan[])[] = runsOf(layers);
  const active: ILayerSpan[] = [];
  for (let r: number = 0; r < runs.length; ++r) {
    const run: readonly ILayerSpan[] = runs[r]!;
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
