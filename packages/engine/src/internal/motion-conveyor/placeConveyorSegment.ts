import type { IAutoMovieTransform } from "@automovie/interface";

import type { ISegment } from "./ISegment";

/** The frame at a station on its segment. */
export function placeConveyorSegment(
  segment: ISegment,
  s: number,
): IAutoMovieTransform {
  const u: number = (s - segment.start) / segment.span;
  return {
    translation: {
      x: segment.origin.x + segment.step.x * u,
      y: segment.origin.y + segment.step.y * u,
      z: segment.origin.z + segment.step.z * u,
    },
    rotation: { ...segment.rotation },
    scale: { x: 1, y: 1, z: 1 },
  };
}
