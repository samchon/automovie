import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

export const BUILDING_INPUTS = {
  stairs: { tread: 0.3, mass: 40, rail: "both" },
  ramp: { width: 1, mass: 300 },
  ladder: { kind: "leaning", width: 0.35, rungDiameter: 0.03, mass: 1 },
  fixedLadder: { kind: "fixed", width: 0.41, rungDiameter: 0.03, mass: 1.5 },
  pole: { kind: "pole", mass: 3 },
  strap: { kind: "strap", run: 0.4, tape: 0.02 },
  speedGate: { kind: "speedGate", wing: 0.02, mass: 150 },
  turnstile: { kind: "turnstile", mass: 60 },
  sectionalDoor: { width: 2.44, height: 2.13, thickness: 0.05, mass: 65 },
  saloonDoor: { gap: 18 * AutoMovieArchetypeUnits.INCH, mass: 8 },
  casement: { kind: "casement", width: 0.9, height: 1.05, sillHeight: 0.914, mass: 40, swing: 90 },
  hung: { kind: "hung", width: 0.9, height: 1.05, sillHeight: 0.914, mass: 40, travel: 0.4 },
  sliding: { kind: "sliding", width: 0.9, height: 1.05, sillHeight: 0.914, mass: 40, travel: 0.25 },
  hatch: { mass: 66.5 },
} as const;
