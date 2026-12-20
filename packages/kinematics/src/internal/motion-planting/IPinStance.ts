import type { IAutoMoviePinStanceTargets as Targets } from "@automovie/interface";

export type IPinStance = (
  resolved: Targets.IProps["resolved"],
  openingTargets?: Targets.IProps["openingTargets"],
) => Targets.IResult;
