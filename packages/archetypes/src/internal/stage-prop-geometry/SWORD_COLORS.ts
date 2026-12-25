import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";

const STEEL = {
  blade: "#c9ccd1",
  guard: "#8a8d91",
  grip: "#4a3324",
  pommel: "#8a8d91",
} as const;

/** Authored colors of each kind of sword, which its author may replace. */
export const SWORD_COLORS: Readonly<
  Record<
    AutoMovieArchetypeSword.Kind,
    Readonly<Record<AutoMovieArchetypeSword.Colored, string>>
  >
> = {
  longsword: STEEL,
  armingSword: STEEL,
  sabre: STEEL,
  katana: { ...STEEL, guard: "#3a3a3a" },
  rapier: STEEL,
  dagger: STEEL,
  knife: STEEL,
};
