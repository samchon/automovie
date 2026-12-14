import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/AutoMovieCorePhysicalBalanceTypes";

/** The authored segments and their total mass. */
export type IAuthoredCaptureProfile = Pick<
  AutoMovieCorePhysicalBalanceTypes.ISense["profile"],
  "segments" | "mass"
>;
