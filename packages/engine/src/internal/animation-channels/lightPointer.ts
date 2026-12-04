import type {
  AutoMovieLightProperty,
  IAutoMovieLightPointer,
} from "@automovie/interface";

import { AutoMovieEngineLightChannelProperties } from "../../resolve/AutoMovieEngineLightChannelProperties";

/** Encode a light identifier as one RFC 6901 token. */
export function formatAnimationLightPointer(
  light: string,
  property: AutoMovieLightProperty,
): string {
  return `/lights/${escapePointerSegment(light)}/${property}`;
}

/** Admit only the property table's own keys. */
export function isAnimatedLightProperty(
  property: string,
): property is AutoMovieLightProperty {
  return Object.hasOwn(AutoMovieEngineLightChannelProperties, property);
}

/** Parse a canonical light address with a nonempty identifier. */
export function parseAnimationLightPointer(
  pointer: string,
): IAutoMovieLightPointer | null {
  const segments: string[] = pointer.split("/");
  if (segments.length !== 4) return null;
  if (segments[0] !== "" || segments[1] !== "lights") return null;
  const property: string = segments[3]!;
  if (!isAnimatedLightProperty(property)) return null;
  const light: string = unescapePointerSegment(segments[2]!);
  if (light.length === 0) return null;
  if (formatAnimationLightPointer(light, property) !== pointer) return null;
  return { light, property };
}

function escapePointerSegment(segment: string): string {
  return segment.replaceAll("~", "~0").replaceAll("/", "~1");
}

function unescapePointerSegment(segment: string): string {
  return segment.replaceAll("~1", "/").replaceAll("~0", "~");
}
