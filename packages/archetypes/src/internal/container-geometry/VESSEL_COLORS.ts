import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";

const POT = { body: "#b9bcc0", handle: "#2c2f33", lid: "#c4c7cb", knob: "#2c2f33" } as const;

/** Authored colors of each vessel; no product was matched. */
export const VESSEL_COLORS: AutoMovieArchetypeVessel.IColors = {
  bowl: { body: "#f2efe8" },
  ashtray: { body: "#8fa3ad" },
  saucepan: POT,
  stockpot: POT,
  vase: { body: "#a9c8d8" },
};
