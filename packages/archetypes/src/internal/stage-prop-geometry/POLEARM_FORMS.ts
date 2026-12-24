import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";

/** Which parts each kind has where its author says nothing. */
export const POLEARM_FORMS: Readonly<
  Record<AutoMovieArchetypePolearm.Kind, Readonly<AutoMovieArchetypePolearm.IForm>>
> = {
  staff: { name: "staff", headed: false, gripped: false },
  spear: { name: "spear", headed: true, gripped: false },
  lance: { name: "lance", headed: true, gripped: true },
};
