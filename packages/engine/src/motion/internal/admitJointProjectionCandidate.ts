import type {
  AutoMovieClinicalAxis,
  IAutoMovieJointPose,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import type { IJointClamp } from "./IJointClamp";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import { readClinicalAxisAngle } from "./readClinicalAxisAngle";
import { readJointProjectionClamp } from "./readJointProjectionClamp";

/*
 * Admit one rig-degree pair of the query's mobile coordinates, in clinical
 * order, through the query's live clamp. The result is never the native
 * scratch record, so a later admission cannot overwrite it.
 */
export function admitJointProjectionCandidate(
  clamp: IJointProjectionClamp,
  frame: IAutoMovieRestFrame | undefined,
  first: AutoMovieClinicalAxis,
  second: AutoMovieClinicalAxis | undefined,
  x: number,
  y: number,
): IAutoMovieJointPose {
  const candidate: IAutoMovieJointPose = clamp.scratch ?? {
    ...clamp.reference,
  };
  candidate[first] = readClinicalAxisAngle(frame, first, x);
  if (second !== undefined)
    candidate[second] = readClinicalAxisAngle(frame, second, y);
  const current: IJointClamp = clamp.props.clamp;
  const input: IAutoMovieJointPose =
    clamp.scratch !== undefined &&
    current !== clamp.initial &&
    AutoMovieEngineKinematics.borrowClampJoint(current) === undefined
      ? { ...candidate }
      : candidate;
  const admitted: IAutoMovieJointPose = readJointProjectionClamp(
    clamp,
    current,
    input,
  );
  return clamp.scratch !== undefined && admitted === clamp.scratch
    ? { ...admitted }
    : admitted;
}
