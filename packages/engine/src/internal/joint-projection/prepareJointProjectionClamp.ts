import type { IAutoMovieJointPose } from "@automovie/interface";
import type { AutoMovieEngineMotionJointProjection } from "../../motion/AutoMovieEngineMotionJointProjection";
import type { IJointClamp } from "./IJointClamp";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import { prepareReadJointProjectionClamp } from "./prepareReadJointProjectionClamp";
import { borrowClampJoint } from "../joint-rom/borrowClampJoint";

/**
 * A reader of one query's reference clamp and of what its later candidate
 * admissions read. The current clamp is looked up once at each call site.
 */
export function prepareJointProjectionClamp(
  props: Pick<AutoMovieEngineMotionJointProjection.IProps, "clamp">,
): (raw: IAutoMovieJointPose) => IJointProjectionClamp {
  return (raw: IAutoMovieJointPose): IJointProjectionClamp => {
    const initial: IJointClamp = props.clamp;
    const nativeInitial: boolean =
      borrowClampJoint(initial) !== undefined;
    const admit: IJointProjectionClamp["admit"] =
      prepareReadJointProjectionClamp({ props, initial, nativeInitial });
    return {
      props,
      initial,
      nativeInitial,
      admit,
      reference: admit(initial, raw),
    };
  };
}
