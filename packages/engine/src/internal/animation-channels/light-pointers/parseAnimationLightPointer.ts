import type { IAutoMovieLightPointer } from "@automovie/interface";
import { formatAnimationLightPointer } from "./formatAnimationLightPointer";
import { isAnimatedLightProperty } from "./isAnimatedLightProperty";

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

function unescapePointerSegment(segment: string): string {
  return segment.replaceAll("~1", "/").replaceAll("~0", "~");
}
