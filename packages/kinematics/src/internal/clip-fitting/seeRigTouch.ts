import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipFrame } from "./IClipFrame";
import type { IClipTouch } from "./IClipTouch";
import { seeClipTouch } from "./seeClipTouch";

/**
 * The touching site of the rig seen from its support.
 *
 * A support that stands still is stated in the frame of the map's place, so the site is
 * read from the rig. One that moves belongs to another body, whose movement is not known
 * here. The place on it is that of the recording with the factor of this touch.
 *
 * @param body The swept links of the rig.
 */
export function seeRigTouch(
  touch: IClipTouch,
  frame: IClipFrame,
  body: Float64Array,
  scale: number,
): IAutoMovieRigidTransform {
  const { stands, scale: own } = touch.entry;
  if (!stands) {
    const { position, rotation }: IAutoMovieRigidTransform = seeClipTouch(
      touch,
      frame,
    );
    return { position: V.scale(position, own ?? scale), rotation };
  }
  const linkPos = vectorAt(body, 7 * touch.link);
  const linkRot = quaternionAt(body, 7 * touch.link + 3);
  const composedPos = V.add(linkPos, Q.rotateVector(linkRot, touch.frame.position));
  const composedRot = Q.multiply(linkRot, touch.frame.rotation);
  const invStands = Q.inverse(stands.rotation);
  return {
    position: Q.rotateVector(invStands, V.subtract(composedPos, stands.position)),
    rotation: Q.multiply(invStands, composedRot),
  };
}
