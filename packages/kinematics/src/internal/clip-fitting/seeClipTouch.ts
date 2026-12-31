import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IClipFrame } from "./IClipFrame";
import type { IClipTouch } from "./IClipTouch";
import { placeClipSpot } from "./placeClipSpot";

/** What touches in the recording, seen from what bears it. */
export function seeClipTouch(
  { point, support }: IClipTouch,
  frame: IClipFrame,
): IAutoMovieRigidTransform {
  return AutoMovieGeometryRigidTransform.prepareRelative(placeClipSpot(frame, support))(
    placeClipSpot(frame, point),
  );
}
