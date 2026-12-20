import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import type { IHumanBreastProjectionPrepared } from "./IHumanBreastProjectionPrepared";

/**
 * Compute the axial world shift `-(lambda - 1) * prepared.anchor * unit(axis)`
 * that cancels the root-law anchor translation so the mound's own axial scale
 * is not applied twice (`Derived`).
 */
export function computeHumanBreastProjectionShift(
  prepared: IHumanBreastProjectionPrepared,
  lambda: number,
  axis: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  if (lambda <= 0)
    throw new Error("breast projection scale ratio lambda must be positive");
  return lambda === 1
    ? [0, 0, 0]
    : AutoMovieGeometrySolidVector.scale(
        humanSegmentFrameUnit(axis),
        -(lambda - 1) * prepared.anchor,
      );
}
