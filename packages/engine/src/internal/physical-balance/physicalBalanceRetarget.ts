import type { IAutoMoviePhysicalBalance } from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";

export function physicalBalanceRetarget(
  input: AutoMovieEnginePhysicalBalance.IRetargetInput,
): IAutoMoviePhysicalBalance.IResult["step"] {
  if (input.unloading) return input.own;
  return input.own === undefined ||
    (input.best.viable === true && input.own.viable !== true)
    ? input.best
    : input.own;
}
