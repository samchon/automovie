import type { AutoMovieLightProperty } from "@automovie/interface";

import { escapePointerSegment } from "./escapePointerSegment";

/** Encode a light identifier as one RFC 6901 token. */
export function formatAnimationLightPointer(
  light: string,
  property: AutoMovieLightProperty,
): string {
  return `/lights/${escapePointerSegment(light)}/${property}`;
}
