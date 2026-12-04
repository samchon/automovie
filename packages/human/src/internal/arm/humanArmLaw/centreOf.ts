import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanArmBones, IAutoMovieHumanArmLawInputs, IAutoMovieHumanArmPrior } from "@automovie/interface";
import { AutoMovieHumanArmBones } from "../../../generation/AutoMovieHumanArmBones";
import { AutoMovieHumanArmPrior } from "../../../generation/AutoMovieHumanArmPrior";

import { direction } from "./direction";

export function centreOf(
  centre: AutoMovieVector3Tuple,
  inputs: IAutoMovieHumanArmLawInputs.IInputs,
  elbow?: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  if (elbow === undefined) return centre;
  const prior: IAutoMovieHumanArmPrior.IArm =
    AutoMovieHumanArmPrior.PRIOR.arm;
  const placed: IAutoMovieHumanArmBones.IBones = AutoMovieHumanArmBones.place(
    centre,
    direction(prior.upper),
    direction(prior.lower),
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
