import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";

const PLAIN = { color: "#55516d", axe: false, sideBlade: false } as const;

/** The head of each kind and what stands beside it where its author says nothing. */
export const STAGE_WEAPON_FORMS: Readonly<
  Record<
    AutoMovieArchetypeStageWeaponProp.Kind,
    Readonly<AutoMovieArchetypeStageWeaponProp.IForm>
  >
> = {
  mace: { ...PLAIN, head: "ball", color: "#795137" },
  pike: { ...PLAIN, head: "upright" },
  shuo: { ...PLAIN, head: "upright" },
  halberd: { ...PLAIN, head: "upright", axe: true },
  longBlade: { ...PLAIN, head: "blade" },
  crescentBlade: { ...PLAIN, head: "blade" },
  sideBlade: { ...PLAIN, head: "blade", sideBlade: true },
  serpentBlade: { ...PLAIN, head: "blade" },
  offsetHammer: { ...PLAIN, head: "block" },
  linked: { ...PLAIN, head: "links" },
};
