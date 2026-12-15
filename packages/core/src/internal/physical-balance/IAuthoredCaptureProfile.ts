import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";

/** The authored segments and their total mass. */
export type IAuthoredCaptureProfile = Pick<
  AutoMovieCorePhysicalBalanceTypes.ISense["profile"],
  "segments" | "mass"
>;
