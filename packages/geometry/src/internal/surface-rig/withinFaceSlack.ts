import { SURFACE_FACE_SLACK } from "./SURFACE_FACE_SLACK";

/** Whether a local coordinate lies in [0, 1] within `SURFACE_FACE_SLACK`. */
export function withinFaceSlack(value: number): boolean {
  return value >= -SURFACE_FACE_SLACK && value <= 1 + SURFACE_FACE_SLACK;
}
