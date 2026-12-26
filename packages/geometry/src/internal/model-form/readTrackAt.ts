import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IModelForm } from "./IModelForm";
import { readCourse } from "./readCourse";

/** Sample a stored plain-data course track at `distance` metres along it. */
export function readTrackAt(
  track: IModelForm.ITrack,
  distance: number,
): IAutoMovieRigidTransform {
  return readCourse({ along: track.along }).at(distance);
}
