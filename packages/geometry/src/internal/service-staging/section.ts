import type { IAutoMovieVector2 } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";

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
      return { x: radius * cosBinary64(angle), y: radius * sinBinary64(angle) };
    },
  );
}
