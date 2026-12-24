import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";

/** An iron piece on its wood. */
const IRON = { tube: "#3f4246", wood: "#6b5a3e", iron: "#3f4246" } as const;

/** A bronze piece. */
const BRONZE = { ...IRON, tube: "#8c6a3a" } as const;

/** Authored colors of each kind of cannon, which its author may replace. */
export const CANNON_COLORS: Readonly<
  Record<
    AutoMovieArchetypeCannon.Kind,
    Readonly<Record<AutoMovieArchetypeCannon.Colored, string>>
  >
> = {
  fieldGun: BRONZE,
  navalGun: IRON,
  mortar: IRON,
  swivelGun: BRONZE,
};
