import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";

/**
 * The standard display heights in metres.
 */
export const STAGE_SHAFT_DISPLAY_HEIGHTS: Readonly<
  Record<AutoMovieArchetypeStageWeaponProp.Kind, number>
> = {
  mace: 0.7,
  pike: 1.95,
  shuo: 1.65,
  halberd: 1.55,
  longBlade: 1.75,
  crescentBlade: 1.85,
  sideBlade: 1.7,
  serpentBlade: 1.8,
  offsetHammer: 0.85,
  linked: 0.95,
};
