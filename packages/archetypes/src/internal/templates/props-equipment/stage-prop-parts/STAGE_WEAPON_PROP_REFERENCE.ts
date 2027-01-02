import type { AutoMovieArchetypeStageWeaponProp } from "../../../../templates/props/AutoMovieArchetypeStageWeaponProp";
import { STAGE_SHAFT_DISPLAY_HEIGHTS } from "../stage-prop-geometry/STAGE_SHAFT_DISPLAY_HEIGHTS";

export const STAGE_WEAPON_PROP_REFERENCE: Readonly<
  Record<AutoMovieArchetypeStageWeaponProp.Kind, Readonly<Record<"height" | "mass", number>>>
> = {
  mace: { height: STAGE_SHAFT_DISPLAY_HEIGHTS.mace, mass: 0.2 },
  pike: { height: STAGE_SHAFT_DISPLAY_HEIGHTS.pike, mass: 0.2 },
  shuo: { height: STAGE_SHAFT_DISPLAY_HEIGHTS.shuo, mass: 0.2 },
  halberd: { height: STAGE_SHAFT_DISPLAY_HEIGHTS.halberd, mass: 0.2 },
  longBlade: { height: STAGE_SHAFT_DISPLAY_HEIGHTS.longBlade, mass: 0.2 },
  crescentBlade: {
    height: STAGE_SHAFT_DISPLAY_HEIGHTS.crescentBlade,
    mass: 0.2,
  },
  sideBlade: { height: STAGE_SHAFT_DISPLAY_HEIGHTS.sideBlade, mass: 0.2 },
  serpentBlade: {
    height: STAGE_SHAFT_DISPLAY_HEIGHTS.serpentBlade,
    mass: 0.2,
  },
  offsetHammer: {
    height: STAGE_SHAFT_DISPLAY_HEIGHTS.offsetHammer,
    mass: 0.2,
  },
  linked: { height: STAGE_SHAFT_DISPLAY_HEIGHTS.linked, mass: 0.2 },
};
