import type { IAutoMoviePhysicalBalance } from "@automovie/interface";

import type { AutoMovieCorePhysicalBalance } from "../../physics/dynamics/AutoMovieCorePhysicalBalance";

export function physicalBalanceRetarget(
  input: AutoMovieCorePhysicalBalance.IRetargetInput,
): IAutoMoviePhysicalBalance.IResult["step"] {
  if (input.unloading) return input.own;
  return input.own === undefined ||
    (input.best.viable === true && input.own.viable !== true)
    ? input.best
    : input.own;
}
