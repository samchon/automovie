import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";

/** The authored segments and their total mass. */
export type IAuthoredCaptureProfile = Pick<
  AutoMovieEnginePhysicalBalanceTypes.ISense["profile"],
  "segments" | "mass"
>;
