import { prepareHumanBendTrunk } from "./prepareHumanBendTrunk";
import { AutoMovieEngineHumanoidRestFrame, AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { motionHumanBendChain } from "./motionHumanBendChain";
import { motionHumanBendStrain } from "./motionHumanBendStrain";
import type { IHumanBendChain } from "./IHumanBendChain";
import type { IHumanBendSearchAngles } from "./IHumanBendSearchAngles";

/*
 * The strain `search` ranks an elbow place by, read from the rotations of
 * another fit of the same arm (`fitChainToTarget`'s `strain`): the upper
 * arm's bone-local rotation, read in the arm's own clinical frame, and the
 * lower arm's world rotation.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Parameter rotation: The hand's world rotation, when its turn counts as strain.
 * Returns: The strain of a candidate, or null when the rig has no arm chain.
 */
export function humanBendSearchStrainOf(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  rotation: IAutoMovieQuaternion | undefined,
):
  | ((
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
      lowerWorld: IAutoMovieQuaternion,
    ) => number)
  | null {
  const chain: IHumanBendChain | null = motionHumanBendChain(
    body,
    prepareHumanBendTrunk(body, {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    }),
    side,
  );
  const neutral: IHumanBendSearchAngles | null = body.hanging[side];
  if (chain === null || neutral === null) return null;
  const upperBone: AutoMovieHumanoidBone = chain.prepared.chain.upper;
  const lowerAxes: IAutoMovieJointAxes | undefined =
    chain.axes[chain.prepared.chain.lower];
  if (lowerAxes === undefined) return null;
  const strained: (
    u: IHumanBendSearchAngles,
    lowerWorld: () => IAutoMovieQuaternion,
  ) => number = motionHumanBendStrain(
    chain,
    body,
    side,
    rotation,
    neutral,
    lowerAxes,
  );
  return (
    upper: IAutoMovieQuaternion,
    _lower: IAutoMovieQuaternion,
    lowerWorld: IAutoMovieQuaternion,
  ): number =>
    strained(
      AutoMovieEngineKinematics.decomposeJointRotation(
        upper,
        chain.axes[upperBone],
        AutoMovieEngineHumanoidRestFrame[upperBone],
        chain.prepared.upperDomain,
      ),
      (): IAutoMovieQuaternion => lowerWorld,
    );
}
