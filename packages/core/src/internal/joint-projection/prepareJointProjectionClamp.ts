import { AutoMovieGeometryRigOperations as Rig } from "@automovie/geometry";
import type { IAutoMovieJointPose } from "@automovie/interface";

import type { AutoMovieCoreMotionJointProjection } from "../../motion/retarget/AutoMovieCoreMotionJointProjection";
import type { IJointClamp } from "./IJointClamp";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import { prepareReadJointProjectionClamp } from "./prepareReadJointProjectionClamp";

/**
 * A reader of one query's reference clamp and of what its later candidate
 * admissions read. The current clamp is looked up once at each call site.
 */
export function prepareJointProjectionClamp(
  props: Pick<AutoMovieCoreMotionJointProjection.IProps, "clamp">,
): (raw: IAutoMovieJointPose) => IJointProjectionClamp {
  let cachedInitial: IJointClamp | undefined;
  let cachedNative: boolean = false;
  let cachedAdmit: IJointProjectionClamp["admit"] | undefined;
  return (raw: IAutoMovieJointPose): IJointProjectionClamp => {
    const initial: IJointClamp = props.clamp;
    let nativeInitial: boolean;
    let admit: IJointProjectionClamp["admit"];
    if (initial === cachedInitial && cachedAdmit !== undefined) {
      nativeInitial = cachedNative;
      admit = cachedAdmit;
    } else {
      nativeInitial = Rig.borrowClampJoint(initial) !== undefined;
      admit =
        prepareReadJointProjectionClamp({ props, initial, nativeInitial });
      cachedInitial = initial;
      cachedNative = nativeInitial;
      cachedAdmit = admit;
    }
    return {
      props,
      initial,
      nativeInitial,
      admit,
      reference: admit(initial, raw),
    };
  };
}
