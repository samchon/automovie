import type { AutoMovieArchetypeClayWorkpiece } from "../../../templates/props/AutoMovieArchetypeClayWorkpiece";

export const CLAY_WORKPIECE_PROFILES: Readonly<Record<AutoMovieArchetypeClayWorkpiece.Kind, AutoMovieArchetypeClayWorkpiece.IProfile>> = {
  mound: { belly: 0.3, foot: [{ up: 0.3, into: 0.5 }, { up: 0.6, into: 0.84 }], shoulder: [{ up: 0.55, into: 0.07 }, { up: 0.75, into: 0.26 }, { up: 0.9, into: 0.58 }, { up: 0.98, into: 1 }], round: 0.25 },
  opened: { belly: 0.35, foot: [{ up: 0.3, into: 0.5 }, { up: 0.6, into: 0.84 }], shoulder: [{ up: 0.55, into: 0.2 }, { up: 0.7, into: 0.5 }, { up: 0.85, into: 0.85 }, { up: 0.95, into: 1 }], round: 0.25 },
  cylinder: { belly: 0.4, foot: [{ up: 0.3, into: 0.5 }, { up: 0.6, into: 0.84 }], shoulder: [{ up: 0.55, into: 0.25 }, { up: 0.7, into: 0.5 }, { up: 0.85, into: 0.8 }, { up: 0.95, into: 1 }], round: 0.25 },
  vessel: { belly: 0.42, foot: [{ up: 0.3, into: 0.5 }, { up: 0.6, into: 0.84 }], shoulder: [{ up: 0.6, into: 0.18 }, { up: 0.75, into: 0.58 }, { up: 0.87, into: 0.92 }, { up: 0.95, into: 1 }], round: 0.25 },
};
