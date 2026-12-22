/** Synthetic assembly measurements for declaration and furnishing cases. */
export const GYM_INPUTS = {
  climbingRope: { anchor: 5, length: 4, mass: 3.6, diameter: 0.04 },
  balancePole: { length: 6, grip: 0.6, hand: 0.12, diameter: 0.03, mass: 8 },
  stilt: { height: 0.65, width: 0.1, length: 0.27, poleDiameter: 0.05, platform: 0.03, mass: 2.5 },
  tightrope: { height: 1.2, span: 8, diameter: 0.022, postRadius: 0.06, overhang: 0.1, mass: 87 },
  plyo: { kind: "wood", height: 0.6, width: 0.7, depth: 0.55, mass: 19 },
  rhythmic: { mass: 0.41 },
  boxing: { width: 0.13 },
  ring: { postDiameter: 0.1, mass: 1100 },
  heavyBag: { height: 1.32, diameter: 0.35, mass: 45 },
  sled: { spacing: 0.5, base: 0.1, hand: 0.12, pole: 0.04, poleMass: 2.3 },
  woodenDummy: {
    height: 1.45, diameter: 0.21, shoulder: 1.3, arm: 0.3, leg: 0.635, mass: 35,
    upperDrop: 0.24, lowerDrop: 0.33, armRadius: 0.025, legRadius: 0.035,
    root: 0.06, tip: 0.12, kneeReach: 0.28,
  },
  trampoline: { mass: 125, railRadius: 0.035, bedThickness: 0.01 },
  balanceBeam: { mass: 85 },
  unevenBars: { mass: 110 },
  springboard: { mass: 20 },
  bench: {
    kind: "flat", length: 1.25, mass: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3,
  },
  dumbbell: { kind: "fixed", handle: 0.13, diameter: 0.03, squat: 0.8, mass: 8 },
  barbell: { grip: 0.6, hand: 0.1, load: 0 },
  kettlebell: { kind: "competition", diameter: 0.21, window: 0.12 },
  rings: { mass: 147, ringMass: 0.3, strapMass: 0.15, cableMass: 0.3 },
  parallel: {
    parallelBars: { kind: "parallelBars", spacing: 0.5, upright: 0.025, mass: 150 },
    dipStation: {
      kind: "dipStation", spacing: 0.55, upright: 0.025, mass: 30,
      height: 1.3, diameter: 0.04, length: 0.6, posts: 0.4,
    },
  },
  bike: {
    saddleHeight: 0.925, handlebarHeight: 1.075, handlebarWidth: 0.5, saddleWidth: 0.16,
    crank: 0.17, bracket: 0.3, reach: 0.45, setback: 0.2, stance: 0.16, grip: 0.03,
    hand: 0.12, pedalWidth: 0.09, pedalDepth: 0.08, pedalThickness: 0.02,
    saddleDepth: 0.26, saddleThickness: 0.03, baseHeight: 0.06, tube: 0.025, crankRadius: 0.01,
  },
  rower: {
    handleWidth: 0.5, rail: 0.08, seatWidth: 0.3, seatDepth: 0.25, seatThickness: 0.05,
    reach: 0.9, plateWidth: 0.12, plateHeight: 0.28, plateThickness: 0.02, tilt: 40,
    grip: 0.032, footDepth: 0.06, caseWidth: 0.5, caseHeight: 0.5, caseDepth: 0.3,
    handleRise: 0.35, handleInset: 0.32, plateInset: 0.55, plateGap: 0.04,
    seatTravel: 0.8, handleTravel: 1.1,
  },
  rope: { cable: "10ft", handle: "SR-1", mass: 0.15 },
  rack: {
    kind: "squat", width: 1.1, height: 2, post: 0.06, hook: 0.08, lip: 0.02, barDiameter: 0.028, mass: 54,
  },
  pullUpBar: {
    gym: { kind: "gym", height: 2.2, length: 1.15, diameter: 0.031, upright: 0.03, mass: 27.5 },
    horizontalBar: { kind: "horizontalBar", upright: 0.04, mass: 60 },
  },
} as const;
