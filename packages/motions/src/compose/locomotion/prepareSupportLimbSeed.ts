import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { humanLimbChain } from "../../posture/internal/humanLimbChain";
import { prepareReadHumanLimbSeed } from "../../posture/internal/prepareReadHumanLimbSeed";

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
 * branches meet (`IAutoMovieHingedArmSwivel.IPreparedTarget.branches`): it keeps the key
 * before's branch until the share at which its mid joint, bending from the one
 * key's bend to the other's at an even rate through straight, is straight, and
 * the key after's from there.
 * Parameter body: The canonical motion body.
 * Parameter limb: The limb.
 * Returns: By the key before and the key after, the seed at a ratio in [0, 1];
 * none where either key places the limb on no hinged chain.
 */
export function prepareSupportLimbSeed(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (
  departed: IAutoMoviePose,
  arrived: IAutoMoviePose,
) => ((ratio: number) => IAutoMovieSwivelSeed) | undefined {
  const seedOf: ReturnType<typeof prepareReadHumanLimbSeed> =
    prepareReadHumanLimbSeed(body, limb);
  const middle: AutoMovieHumanoidBone = humanLimbChain(limb).lower;
  // Resolution assembles the skeleton's joint order before replacing fits.
  const middlePlace: number = body.skeleton.bones.findIndex(
    ({ bone }) => bone === middle,
  );
  function bent(pose: IAutoMoviePose): number {
    return Math.abs(pose.joints[middlePlace]?.flexion ?? 0);
  }
  return (departed, arrived) => {
    const from: IAutoMovieSwivelSeed | null = seedOf(departed);
    const to: IAutoMovieSwivelSeed | null = seedOf(arrived);
    if (from === null || to === null) return undefined;
    const swivel: number = AutoMovieEngineMath.wrapDegrees(
      to.swivel - from.swivel,
    );
    const turned: number = from.twist ?? 0;
    const twist: number = (to.twist ?? 0) - turned;
    const before: number = bent(departed);
    const after: number = bent(arrived);
    const straight: number =
      from.branch === to.branch || before + after === 0
        ? Infinity
        : before / (before + after);
    return (ratio: number): IAutoMovieSwivelSeed => ({
      swivel: from.swivel + swivel * ratio,
      branch: ratio < straight ? from.branch : to.branch,
      twist: turned + twist * ratio,
    });
  };
}
