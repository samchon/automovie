import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";

/** What each named piece is made as. */
export const ARMOUR_FORMS = {
  openHelmet: { shell: "dome" },
  closedHelmet: { shell: "dome" },
  brimmedHelmet: { shell: "brimmed" },
  cuirass: { shell: "trunk", wall: "plate" },
  mail: { shell: "trunk", wall: "mail" },
  gauntlet: { shell: "limb", segment: "hand" },
  vambrace: { shell: "limb", segment: "lowerArm" },
  greave: { shell: "limb", segment: "lowerLeg" },
} as const satisfies Readonly<
  Record<AutoMovieArchetypeArmour.Kind, AutoMovieArchetypeArmour.IForm>
>;
