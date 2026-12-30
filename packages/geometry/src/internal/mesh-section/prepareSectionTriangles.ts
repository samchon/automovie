/** Index half-open height spans (minimum, maximum] for repeated plane cuts.
 * Every subtree covers a contiguous range of lower endpoints. Its greatest
 * upper endpoint and its first lower endpoint bound every member exactly.
 */
export function prepareSectionTriangles(
  indices: ArrayLike<number>,
  heights: Float64Array,
): (station: number) => number[] {
  const count: number = Math.floor(indices.length / 3);
  const order: Uint32Array = new Uint32Array(count);
  const low: Float64Array = new Float64Array(count);
  const high: Float64Array = new Float64Array(count);
  let size: number = 0;
  for (let t: number = 0; t < count; ++t) {
    const a: number = heights[indices[3 * t]!]!;
    const b: number = heights[indices[3 * t + 1]!]!;
    const c: number = heights[indices[3 * t + 2]!]!;
    low[t] = Math.min(a, b, c);
    high[t] = Math.max(a, b, c);
    if (low[t]! < high[t]!) order[size++] = t;
  }
  order.subarray(0, size).sort((a: number, b: number): number => low[a]! - low[b]!);
  const maximum: Float64Array = new Float64Array(size);
  function build(start: number, end: number): number {
    if (start === end) return -Infinity;
    const mid: number = Math.floor((start + end) / 2);
    const value: number = Math.max(
      high[order[mid]!]!, build(start, mid), build(mid + 1, end),
    );
    maximum[mid] = value;
    return value;
  }
  build(0, size);
  return (station: number): number[] => {
    const hits: number[] = [];
    function visit(start: number, end: number): void {
      if (start === end || low[order[start]!]! >= station) return;
      const mid: number = Math.floor((start + end) / 2);
      if (maximum[mid]! < station) return;
      const t: number = order[mid]!;
      visit(start, mid);
      if (low[t]! >= station) return;
      if (high[t]! >= station) hits.push(t);
      visit(mid + 1, end);
    }
    visit(0, size);
    // Crossing insertion, tied extrema and chain starts follow source order.
    return hits.sort((a: number, b: number): number => a - b);
  };
}
