import { prepareHumanBendTrunk } from "./prepareHumanBendTrunk";
import { AutoMovieEngineHumanoidRestFrame, AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareHumanBendChain } from "./motionHumanBendChain";
import { prepareHumanBendStrain } from "./motionHumanBendStrain";
import type { IHumanBendChain } from "./IHumanBendChain";
import type { IHumanBendSearchAngles } from "./IHumanBendSearchAngles";

/*
 * The strain `search` ranks an elbow place by, read from the rotations of
 * another fit of the same arm (`fitChainToTarget`'s `strain`): the upper
 * arm's bone-local rotation, read in the arm's own clinical frame, and the
 * lower arm's world rotation.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: The stage of the hand's world rotation, when its turn counts as
 * strain, that returns the strain of a candidate, or null when the rig has no
 * arm chain.
 */
export function prepareHumanBendSearchStrainOf(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
):
  | ((
      rotation: IAutoMovieQuaternion | undefined,
    ) => (
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
      lowerWorld: IAutoMovieQuaternion,
    ) => number)
  | null {
  const chain: IHumanBendChain | null = prepareHumanBendChain(body, side)(
    prepareHumanBendTrunk(body)({ root: { x: 0, y: 0, z: 0 }, yaw: 0 }),
  );
  const neutral: IHumanBendSearchAngles | null = body.hanging[side];
  if (chain === null || neutral === null) return null;
  const upperBone: AutoMovieHumanoidBone = chain.prepared.chain.upper;
  const lowerAxes: IAutoMovieJointAxes | undefined =
    chain.axes[chain.prepared.chain.lower];
  if (lowerAxes === undefined) return null;
  const upperAxes: IAutoMovieJointAxes | undefined = chain.axes[upperBone];
  const upperRest: (typeof AutoMovieEngineHumanoidRestFrame)[AutoMovieHumanoidBone] =
    AutoMovieEngineHumanoidRestFrame[upperBone];
  const strain: ReturnType<typeof prepareHumanBendStrain> =
    prepareHumanBendStrain(chain, body, side, neutral, lowerAxes);
  return (rotation: IAutoMovieQuaternion | undefined) => {
    const strained: (
      u: IHumanBendSearchAngles,
      lowerWorld: () => IAutoMovieQuaternion,
    ) => number = strain(rotation);
    return (
      upper: IAutoMovieQuaternion,
      _lower: IAutoMovieQuaternion,
      lowerWorld: IAutoMovieQuaternion,
    ): number =>
      strained(
        AutoMovieEngineKinematics.decomposeJointRotation(
          upper,
          upperAxes,
          upperRest,
          chain.prepared.upperDomain,
        ),
        (): IAutoMovieQuaternion => lowerWorld,
      );
  };
}
