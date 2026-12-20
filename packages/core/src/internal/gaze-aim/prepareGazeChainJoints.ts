import type {
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { AutoMovieGeometryJointRomOperations as SharedJointRom } from "@automovie/geometry";
const readJointRomConstraint = SharedJointRom.readJointRomConstraint;
import { HEAD } from "./HEAD";
import { NECK } from "./NECK";
import { prepareShareOf } from "./prepareShareOf";

export function prepareGazeChainJoints(
  rig: IAutoMovieSkeleton | null,
): (flexionDeg: number, twistDeg: number) => IAutoMovieJointPose[] {
  const head: IAutoMovieBone | null =
    rig?.bones.find((entry: IAutoMovieBone): boolean => entry.bone === HEAD) ??
    null;
  const neck: IAutoMovieBone | null =
    rig?.bones.find((entry: IAutoMovieBone): boolean => entry.bone === NECK) ??
    null;
  if (head === null || neck === null || head.parent !== NECK)
    return (flexionDeg: number, twistDeg: number): IAutoMovieJointPose[] => [
      { bone: HEAD, flexion: flexionDeg, abduction: null, twist: twistDeg },
    ];
  const headRom: IAutoMovieJointConstraint =
    readJointRomConstraint(HEAD, head.constraint)!;
  const neckRom: IAutoMovieJointConstraint =
    readJointRomConstraint(NECK, neck.constraint)!;
  const headFlexionOf: (need: number) => number = prepareShareOf(
    headRom.flexion,
  );
  const neckFlexionOf: (need: number) => number = prepareShareOf(
    neckRom.flexion,
  );
  const headTwistOf: (need: number) => number = prepareShareOf(headRom.twist);
  const neckTwistOf: (need: number) => number = prepareShareOf(neckRom.twist);
  return (flexionDeg: number, twistDeg: number): IAutoMovieJointPose[] => {
    const headFlexion: number = headFlexionOf(flexionDeg);
    const neckFlexion: number = neckFlexionOf(flexionDeg - headFlexion);
    const headTwist: number = headTwistOf(twistDeg);
    const neckTwist: number = neckTwistOf(twistDeg - headTwist);
    const aimed: IAutoMovieJointPose = {
      bone: HEAD,
      flexion: flexionDeg - neckFlexion,
      abduction: null,
      twist: twistDeg - neckTwist,
    };
    return neckFlexion !== 0 || neckTwist !== 0
      ? [
          {
            bone: NECK,
            flexion: neckFlexion === 0 ? null : neckFlexion,
            abduction: null,
            twist: neckTwist === 0 ? null : neckTwist,
          },
          aimed,
        ]
      : [aimed];
  };
}
