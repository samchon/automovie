import type { AutoMovieArchetypeArmour } from "../../../models/weapons/AutoMovieArchetypeArmour";

/**
 * What the author of an unworn exhibit states for each kind of armour.
 *
 * The museum records give no gauge, and no depth for a shirt laid flat.
 */
export const ARMOUR_INPUTS = {
  openHelmet: { kind: "openHelmet", thickness: 0.0015 },
  closedHelmet: { kind: "closedHelmet", thickness: 0.0015 },
  brimmedHelmet: { kind: "brimmedHelmet", thickness: 0.0015 },
  cuirass: { kind: "cuirass", model: "met23084" },
  mail: { kind: "mail", model: "met34324", depth: 0.25 },
  gauntlet: { kind: "gauntlet", thickness: 0.0015 },
  vambrace: { kind: "vambrace", thickness: 0.0015 },
  greave: { kind: "greave", thickness: 0.0015 },
} as const satisfies Readonly<
  Record<AutoMovieArchetypeArmour.Kind, Readonly<Record<string, string | number>>>
>;
