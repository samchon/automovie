import type { IAutoMovieVector2 } from "@automovie/interface";

/**
 * A regular section of the given radius, in the sweep's own profile plane.
 */
export function section(
  radius: number,
  sides: number,
): IAutoMovieVector2[] {
  return Array.from(
    { length: sides },
    (_unused: unknown, index: number): { x: number; y: number } => {
      const angle: number = (2 * Math.PI * index) / sides;
      return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
    },
  );
}
