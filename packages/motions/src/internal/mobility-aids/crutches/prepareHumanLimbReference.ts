import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbReference,
  IAutoMoviePlantChain,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanLimbChain } from "../../limb-chain-placement/humanLimbChain";
import { prepareRead } from "./prepareHumanLimbReference-operations/prepareRead";

/**
 * A limb's reference solution read off a pose: the clinical angles of its
 * upper and lower bones.
 *
 *   A law solves the limb once at the instant its action is about (the
 *   grasp, the clasp, the placement) and hands the result to every goal of
 *   the stroke as `HumanPosture.IGoal.reference`.
 *
 * @param limb The limb.
 * @returns The reader of the reference from the pose the limb was solved in.
 */
export function prepareHumanLimbReference(
  limb: AutoMovieHumanLimb,
): (pose: IAutoMoviePose) => IAutoMovieHumanLimbReference {
  const bones: IAutoMoviePlantChain = humanLimbChain(limb);
  const upper = prepareRead(bones.upper);
  const lower = prepareRead(bones.lower);
  return (pose: IAutoMoviePose): IAutoMovieHumanLimbReference => ({
    upper: upper(pose),
    lower: lower(pose),
  });
}
