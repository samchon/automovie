import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";

/** The live target poses and an optional authored command. */
export type IAuthoredCaptureSense = Pick<
  AutoMovieEnginePhysicalBalanceTypes.ISense,
  "command" | "targets"
>;
