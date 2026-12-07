import { AutoMovieEngineVector3 } from "@automovie/engine";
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
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    props.point,
    props.from,
  );
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    toward,
    props.normal,
    -AutoMovieEngineVector3.dot(toward, props.normal),
  );
  return prepareRotation(props.side)({
    fingers:
      AutoMovieEngineVector3.length(along) > 0
        ? along
        : { x: 0, y: 0, z: 1 },
    palm: AutoMovieEngineVector3.scale(props.normal, -1),
  });
}
