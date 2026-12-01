import type { IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import type { AutoMovieEngineMotionJointProjection } from "../AutoMovieEngineMotionJointProjection";
import type { IJointClamp } from "./IJointClamp";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import { readJointProjectionClamp } from "./readJointProjectionClamp";

/*
 * Read one query's reference clamp and keep what its later candidate
 * admissions read. The current clamp is looked up once at each call site. A
 * native clamp's first reference is an own-data record, so one private scratch
 * replaces later input clones.
 */
export function prepareJointProjectionClamp(
  props: Pick<AutoMovieEngineMotionJointProjection.IProps, "clamp">,
  raw: IAutoMovieJointPose,
): IJointProjectionClamp {
  const initial: IJointClamp = props.clamp;
  const nativeInitial: boolean =
    AutoMovieEngineKinematics.borrowClampJoint(initial) !== undefined;
  const args: [IAutoMovieJointPose] = [raw];
  const reference: IAutoMovieJointPose = readJointProjectionClamp(
    { props, initial, nativeInitial, args },
    initial,
    raw,
  );
  return {
    props,
    initial,
    nativeInitial,
    args,
    reference,
    scratch: nativeInitial ? { ...reference } : undefined,
  };
}
