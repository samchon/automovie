import type { AutoMovieHumanoidBone, IAutoMovieJointConstraint, IAutoMovieJointPose, IAutoMoviePreparedJointRotationFrame, IAutoMovieQuaternion, IAutoMovieScanJointRom } from "@automovie/interface";

import type { IRomScan } from "./IRomScan";
import { prepareScanJointRom } from "./prepareScanJointRom";

export function prepareJointRomScan(
  bone: AutoMovieHumanoidBone,
  constraint: IAutoMovieJointConstraint,
  rig?: IAutoMoviePreparedJointRotationFrame,
): (joint: IAutoMovieJointPose, rotation?: IAutoMovieQuaternion) => number {
  const scan: IRomScan = prepareScanJointRom(
    bone,
    constraint,
    rig,
  );
  return (
    joint: IAutoMovieJointPose,
    rotation?: IAutoMovieQuaternion,
  ): number => {
    let total: number = 0;
    scan(
      joint,
      (
        _part: IAutoMovieScanJointRom.Part,
        _actual: number,
        overshoot: number,
      ): void => {
        total += overshoot;
      },
      rotation,
    );
    return total;
  };
}
