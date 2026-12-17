import type {
  IAutoMoviePropBox,
  IAutoMoviePropSupportFace,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  preparePropSupportProbes,
} from "../prop-staging/preparePropSupportProbes";
import { prepareSurfaceGround } from "../surface-ground/prepareSurfaceGround";
import type { ReadSupportGap } from "./ReadSupportGap";

/*
 * How far a downward face stands above a piece's box top, in metres, read at
 * the deepest of the prepared contact probes, or null when no probe lies under
 * the face.
 */
export function prepareUndersideGap(
  face: IAutoMoviePropSupportFace,
): ReadSupportGap {
  const height: (x: number, z: number) => number = prepareSurfaceGround(
    face.height,
  );
  const probes: (bounds: IAutoMoviePropBox) => IAutoMovieVector3[] =
    preparePropSupportProbes(face);
  return (bounds: IAutoMovieSubjectBox): number | null => {
    let gap: number | null = null;
    for (const probe of probes(bounds)) {
      const rise: number = height(probe.x, probe.z) - bounds.max.y;
      gap = gap === null ? rise : Math.min(gap, rise);
    }
    return gap;
  };
}
