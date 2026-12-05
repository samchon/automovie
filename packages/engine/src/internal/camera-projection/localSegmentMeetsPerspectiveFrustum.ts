import type { IAutoMovieLocalSegmentMeetsPerspectiveFrustum } from "@automovie/interface";

import { planeValue } from "./planeValue";

/**
 * Test a camera-local segment against the delivery frustum.
 *
 * Use metres, with local ?Z forward and +Y up. The crop uses NDC. Contact with
 * a frustum face counts.
 */
export function localSegmentMeetsPerspectiveFrustum(
  props: IAutoMovieLocalSegmentMeetsPerspectiveFrustum.IProps,
): boolean {
  let lower: number = 0;
  let upper: number = 1;
  for (let plane: number = 0; plane < 6; ++plane) {
    const at0: number = planeValue(props, plane, props.from);
    const at1: number = planeValue(props, plane, props.to);
    const slope: number = at1 - at0;
    // Parallel to the plane: the whole segment is on one side of it, so the
    // sign at either end decides, and there is no crossing to narrow with.
    if (slope === 0) {
      if (at0 > 0) return false;
      continue;
    }
    const crossing: number = -at0 / slope;
    if (slope > 0) upper = Math.min(upper, crossing);
    else lower = Math.max(lower, crossing);
    if (lower > upper) return false;
  }
  return true;
}
