/** Installation dimensions in metres, supported mass and assembly masses in kilograms. */
export const PLUMBING_INPUTS = {
  beerTap: { plate: 0.01, bodyWidth: 0.025, studWidth: 0.01, headWidth: 0.305, mass: 5 },
  tap: {
    diameter: 0.04, spoutDiameter: 0.02, turn: 90,
    lever: { width: 0.015, height: 0.012, depth: 0.09 }, mass: 1,
  },
  valve: {
    pipeLength: 0.65, pipeWall: 0.008, bonnetDiameter: 0.16, bonnetHeight: 0.25,
    stemDiameter: 0.024, rimDiameter: 0.02, spokeDiameter: 0.014,
    maximumMass: 90, mass: 65,
  },
} as const;
