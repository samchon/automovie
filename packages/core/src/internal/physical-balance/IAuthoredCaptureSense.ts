import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";

/** The live target poses and an optional authored command. */
export type IAuthoredCaptureSense = Pick<
  AutoMovieCorePhysicalBalanceTypes.ISense,
  "command" | "targets"
>;
