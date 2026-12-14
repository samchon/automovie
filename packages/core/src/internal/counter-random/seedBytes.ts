/**
 * Yield the UTF-8 bytes of the film seed and each ID, each followed by 0xff.
 * Keep each source chunk bounded and retain pairs across UTF-16 boundaries.
 */
export function* seedBytes(
  filmSeed: string,
  ids: readonly string[],
): IterableIterator<number> {
  const encoder: TextEncoder = new TextEncoder();
  const chunkUnits: number = 4096;
  for (let field: number = 0; field <= ids.length; ++field) {
    const text: string = field === 0 ? filmSeed : ids[field - 1]!;
    for (let start: number = 0; start < text.length; ) {
      let end: number = Math.min(start + chunkUnits, text.length);
      const last: number = text.charCodeAt(end - 1);
      if (end < text.length && last >= 0xd800 && last <= 0xdbff) --end;
      yield* encoder.encode(text.slice(start, end));
      start = end;
    }
    yield 0xff;
  }
}
