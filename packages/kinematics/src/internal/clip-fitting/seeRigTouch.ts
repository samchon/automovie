import {
  AutoMovieGeometryRigidTransform as Rigid,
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
  const link: IAutoMovieRigidTransform = {
    position: vectorAt(body, 7 * touch.link),
    rotation: quaternionAt(body, 7 * touch.link + 3),
  };
  return Rigid.prepareRelative(stands)(Rigid.prepareCompose(link)(touch.frame));
}
