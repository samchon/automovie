import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

import type { IJointComposer } from "../kinematics/joint-rotation/IJointComposer";

/*
 * One bone's maps of a pose's codec.
 */
export interface ICodecBone {
  rotation: IJointComposer;
  angles: (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles;
  ball: boolean;
}
