/** Installation dimensions in metres and assembly masses in kilograms. */
export const PLUMBING_INPUTS = {
  beerTap: {
    plate: 0.01, bodyWidth: 0.025, studWidth: 0.01, headWidth: 0.305, pull: 40, mass: 5,
  },
  tap: {
    diameter: 0.04, spoutDiameter: 0.02, turn: 90, lift: 25,
    leverWidth: 0.015, leverHeight: 0.012, leverDepth: 0.09, mass: 1,
  },
  valve: {
    pipeLength: 0.65, pipeWall: 0.008, bodyDiameter: 0.2, bodyLength: 0.23,
    bonnetDiameter: 0.13, bonnetHeight: 0.25, gateThickness: 0.03, stemLead: 0.008,
    stemDiameter: 0.024, rimDiameter: 0.02, spokeDiameter: 0.014, mass: 65,
  },
} as const;
