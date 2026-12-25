import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";

export const VESSEL_MODELS = {
  bowl: {
    ikea365: { diameter: 0.16, height: 0.07, mass: 0.44 },
    sunnyDay18: { diameter: 0.166, height: 0.079, mass: 0.477 },
    sunnyDayCereal: { diameter: 0.122, height: 0.08, mass: 0.3 },
  },
  ashtray: {
    nachtmann: { diameter: 0.1, height: 0.03, mass: 0.258 },
    harris: { diameter: 0.168, height: 0.035, mass: 1.7 },
  },
} satisfies Readonly<
  Partial<
    Record<
      AutoMovieArchetypeVessel.Kind,
      Readonly<
        Record<string, AutoMovieArchetypeVessel.Figures>
      >
    >
  >
>;
