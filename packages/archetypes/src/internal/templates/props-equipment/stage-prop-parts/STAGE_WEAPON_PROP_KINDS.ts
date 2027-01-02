import type { AutoMovieArchetypeStageWeaponProp } from "../../../../templates/props/AutoMovieArchetypeStageWeaponProp";
import { kindsOf } from "../authored-measures/kindsOf";

export const STAGE_WEAPON_PROP_KINDS: readonly AutoMovieArchetypeStageWeaponProp.Kind[] = kindsOf<AutoMovieArchetypeStageWeaponProp.Kind>({
  mace: true,
  pike: true,
  shuo: true,
  halberd: true,
  longBlade: true,
  crescentBlade: true,
  sideBlade: true,
  serpentBlade: true,
  offsetHammer: true,
  linked: true,
});
