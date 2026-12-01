import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { readHumanLimbSeed } from "../../posture/internal/readHumanLimbSeed";
import { humanLimbChain } from "../../posture/internal/humanLimbChain";

/*
 * The trajectory of a limb's swivel and bend branch between two support keys, so
 * the fit between them meets each key as the key holds the limb: near a
 * straight limb its end and its pole leave the swivel all but free, and a fit
 * left to choose takes it elsewhere (a held upper arm's twist 23 degrees off
 * the key it arrived at; a swinging knee turned onto another bend between its
 * keys).
 *
 * The swivel runs from the key before's to the key after's the shorter way
 * round, and the mid bone's distal twist likewise. A limb the keys bend on
 * opposite branches passes through straight between them, where the two
 * branches meet (`AutoMovieEngineHingedArmSwivel.branches`): it keeps the key
 * before's branch until the share at which its mid joint, bending from the one
 * key's bend to the other's at an even rate through straight, is straight, and
 * the key after's from there.
 * Parameter body: The canonical motion body.
 * Parameter limb: The limb.
 * Parameter a: The key before.
 * Parameter b: The key after.
 * Returns: The seed at a share in [0, 1]; none where either key places the
 * limb on no hinged chain.
 */
export function supportLimbSeed(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  a: IAutoMovieMotionHumanPosture,
  b: IAutoMovieMotionHumanPosture,
): ((share: number) => IAutoMovieSwivelSeed) | undefined {
  const posed: readonly [IAutoMoviePose, IAutoMoviePose] = [
    resolveHumanPosture(body, a).pose,
    resolveHumanPosture(body, b).pose,
  ];
  const from: IAutoMovieSwivelSeed | null = readHumanLimbSeed(
    body,
    posed[0],
    limb,
  );
  const to: IAutoMovieSwivelSeed | null = readHumanLimbSeed(
    body,
    posed[1],
    limb,
  );
  if (from === null || to === null) return undefined;
  const swivel: number = AutoMovieEngineMath.wrapDegrees(
    to.swivel - from.swivel,
  );
  const twist: number = (to.twist ?? 0) - (from.twist ?? 0);
  const middle: AutoMovieHumanoidBone = humanLimbChain(limb).lower;
  function bent(pose: IAutoMoviePose): number {
    return Math.abs(
      pose.joints.find(
        (joint: IAutoMovieJointPose): boolean => joint.bone === middle,
      )?.flexion ?? 0,
    );
  }
  const before: number = bent(posed[0]);
  const after: number = bent(posed[1]);
  const straight: number =
    from.branch === to.branch || before + after === 0
      ? Infinity
      : before / (before + after);
  return (share: number): IAutoMovieSwivelSeed => ({
    swivel: from.swivel + swivel * share,
    branch: share < straight ? from.branch : to.branch,
    twist: (from.twist ?? 0) + twist * share,
  });
}
