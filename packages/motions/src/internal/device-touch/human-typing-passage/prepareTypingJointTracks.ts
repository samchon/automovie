import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import { humanArmTrajectoryGrid } from "../../arm-trajectory/humanArmTrajectoryGrid";
import { prepareHumanJointTrack } from "../../prepared-tracks/prepareHumanJointTrack";
import type { ITypingJointKey } from "./ITypingJointKey";

/**
 * Key the fitted arm and digit joints at display spacing and press instants.
 *
 * The replace tracks run in the same stage as the entry's limb joints.
 * Composition lists them after the base, so each selected joint keeps its
 * fitted keystrokes.
 */
export function prepareTypingJointTracks(
  posture: (t: number) => IAutoMovieMotionHumanPosture,
  end: number,
  presses: number[],
  sides: readonly AutoMovieHumanSide[],
  fingers: readonly AutoMovieHumanoidBone[],
): IAutoMovieMotionHumanPreparedJoint[] {
  const keys: readonly ITypingJointKey[] = humanArmTrajectoryGrid({
    start: 0,
    ready: presses[0]!,
    relax: end,
    end,
    knots: presses,
  }).map(
    (time: number): ITypingJointKey => ({ time, joints: posture(time).joints }),
  );
  const bones: readonly AutoMovieHumanoidBone[] = [
    ...sides.flatMap(
      (side: AutoMovieHumanSide): AutoMovieHumanoidBone[] => [
        `${side}UpperArm`,
        `${side}LowerArm`,
        `${side}Hand`,
      ],
    ),
    ...fingers,
  ];
  return bones.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint =>
      prepareHumanJointTrack({
        start: 0,
        end,
        bone,
        blend: "replace",
        angles: keys.map(
          ({
            time,
            joints,
          }: ITypingJointKey): AutoMovieEngineMotionKeyCurve.IVectorKey => {
            const [x, y, z]: readonly [number, number, number] = joints[bone]!;
            return { type: "pass", time, value: { x, y, z } };
          },
        ),
      }),
  );
}
