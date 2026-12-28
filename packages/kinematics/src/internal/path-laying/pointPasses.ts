/** An omitted point uses its own second or the preceding place. A moment that never comes keeps the end. */
export function pointPasses(
  passes: number[],
  stops: readonly { readonly point: number | null }[],
  way: readonly { readonly at: number }[],
  seconds: Float64Array | null,
  duration: number,
  begin: number = 0,
  end: number = 1,
): void {
  const retained = new Uint8Array(passes.length);
  stops.forEach(({ point }, index) => {
    if (point === null) return;
    passes[point] = way[index]!.at;
    retained[point] = 1;
  });
  passes.forEach((_, point) => {
    if (retained[point]) return;
    if (!seconds) passes[point] = point === 0 ? 0 : passes[point - 1]!;
    else if (seconds[point]! < Infinity)
      passes[point] = Math.min(end, Math.max(begin, seconds[point]! / duration));
  });
}
