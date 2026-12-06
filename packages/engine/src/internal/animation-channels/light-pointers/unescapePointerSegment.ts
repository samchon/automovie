/** Unescape one RFC 6901 reference token: `~1` as `/`, then `~0` as `~`. */
export function unescapePointerSegment(segment: string): string {
  return segment.replaceAll("~1", "/").replaceAll("~0", "~");
}
