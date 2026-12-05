import type { AutoMovieLightProperty } from "@automovie/interface";

/** Encode a light identifier as one RFC 6901 token. */
export function formatAnimationLightPointer(
  light: string,
  property: AutoMovieLightProperty,
): string {
  return `/lights/${escapePointerSegment(light)}/${property}`;
}

function escapePointerSegment(segment: string): string {
  return segment.replaceAll("~", "~0").replaceAll("/", "~1");
}
