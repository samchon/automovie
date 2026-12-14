import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareRotation } from "../hand-placement/human-hand/prepareRotation";

/**
 * The rotation one hand keeps while it presses a row of sites: the fingers
 * toward the site from the body's root, laid across the site's normal, and
 * the palm against the normal.
 */
export function handPressFacing(
  props: IAutoMovieMotionHumanHand.IPressFacing,
): IAutoMovieQuaternion {
  const toward: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    props.point,
    props.from,
  );
  const along: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    toward,
    props.normal,
    -AutoMovieCoreVector3.dot(toward, props.normal),
  );
  return prepareRotation(props.side)({
    fingers:
      AutoMovieCoreVector3.length(along) > 0
        ? along
        : { x: 0, y: 0, z: 1 },
    palm: AutoMovieCoreVector3.scale(props.normal, -1),
  });
}
