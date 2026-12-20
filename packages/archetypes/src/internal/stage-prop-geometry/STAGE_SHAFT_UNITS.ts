import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";

/**
 * The size axis measures from the base plane to the uppermost visible part.
 */
export const STAGE_SHAFT_UNITS: Readonly<
  Record<AutoMovieArchetypeStageWeaponProp.Dimension, "m" | "kg">
> = {
  mass: "kg",
  height: "m",
};
