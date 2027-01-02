import type { AutoMovieArchetypeEarbuds } from "../../../../templates/props/AutoMovieArchetypeEarbuds";

export const EARBUDS_REFERENCE: {
  readonly earbud: Omit<
    AutoMovieArchetypeEarbuds.IEarbudParams,
    "kind" | "location" | "id" | "side" | "build" | "colors"
  >;
  readonly chargingCase: Omit<
    AutoMovieArchetypeEarbuds.ICaseParams,
    "kind" | "location" | "id" | "build" | "colors"
  >;
} = {
  earbud: {
    headDiameter: 0.017,
    tipDiameter: 0.01,
    stemDiameter: 0.006,
    stemLength: 0.022,
    mass: 0.005,
  },
  chargingCase: {
    caseWidth: 0.068,
    caseHeight: 0.045,
    caseDepth: 0.025,
    lidHeight: 0.014,
    slotDiameter: 0.018,
    lidAngle: 105,
    mass: 0.045,
  },
};
