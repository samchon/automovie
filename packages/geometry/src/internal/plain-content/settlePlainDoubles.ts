/** Canonicalize little-endian binary64 payloads, preserving both signs of zero and infinity. */
export function settlePlainDoubles(
  view: DataView,
  begin: number,
  end: number,
): void {
  for (let at: number = begin; at < end; at += 8) {
    const high: number = view.getUint32(at + 4, true) & 0x7fffffff;
    if (
      high > 0x7ff00000 ||
      (high === 0x7ff00000 &&
      view.getUint32(at, true) !== 0)
    )
      view.setBigUint64(at, 0x7ff8000000000000n, true);
  }
}
