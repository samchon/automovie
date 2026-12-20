/** Escape one RFC 6901 reference token: `~` as `~0`, then `/` as `~1`. */
export function escapePointerSegment(segment: string): string {
  return segment.replaceAll("~", "~0").replaceAll("/", "~1");
}
