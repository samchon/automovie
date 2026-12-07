import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmBones,
  IAutoMovieHumanArmLawInputs,
  IAutoMovieHumanArmPrior,
} from "@automovie/interface";

import { humanArmBonesPlace } from "../arm-bones/humanArmBonesPlace";
import { HUMAN_ARM_PRIOR_PRIOR } from "../arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import { humanArmLawDirection } from "./humanArmLawDirection";

/**
 * The glenohumeral centre the bones stand on: the given centre, moved so the
 * elbow centre stands at a skeleton's elbow when one is given, the bones'
 * lengths and directions kept. Two calls that place the bones alike build
 * the same law.
 *
 * @param centre The glenohumeral centre.
 * @param inputs Lengths.
 * @param elbow The skeleton's elbow, if any.
 * @returns The placed centre.
 */
export function humanArmLawCentreOf(
  centre: AutoMovieVector3Tuple,
  inputs: IAutoMovieHumanArmLawInputs.IInputs,
  elbow?: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  if (elbow === undefined) return centre;
  const prior: IAutoMovieHumanArmPrior.IArm =
    HUMAN_ARM_PRIOR_PRIOR.arm;
  const placed: IAutoMovieHumanArmBones.IBones = humanArmBonesPlace(
    centre,
    humanArmLawDirection(prior.upper),
    humanArmLawDirection(prior.lower),
    inputs.upper,
    inputs.lower,
    inputs.acromionProjection,
  );
  const shift: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    elbow,
    placed.elbow,
  );

  return [centre[0] + shift[0], centre[1] + shift[1], centre[2] + shift[2]];
}
