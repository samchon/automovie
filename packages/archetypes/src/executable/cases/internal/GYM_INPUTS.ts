/** One authored column, from which the maker's machines below differ. */
const CABLE_COLUMN = {
  height: 2.2, width: 0.7, depth: 0.75, tube: 0.06, mass: 180,
  stackMass: 90, selected: 20, stackWidth: 0.3, stackDepth: 0.15, stackHeight: 0.9, ratio: 2,
  low: 0.25, high: 1.95, reach: 0.18, pulley: 0.12, cable: 0.006, hang: 0.2, draw: 2,
  handleLength: 0.13, handleDiameter: 0.032, yoke: 0.09,
} as const;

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
  /**
   * A bench of the sizes and angles its maker states: back pad 1.06 m, seat pad
   * 0.29 m, both 0.30 m wide with 0.036 m between them, 0.44 m high, 52 kg, feet
   * 0.19 and 0.66 m across a footprint 1.46 m long, back from 8 degrees down to
   * 85 up, seat up to 30. The other figures are authored for the case.
   *
   * @reference https://dk.repfitness.com/products/ab-5200-2-0, Dimensions: pads,
   *   gap, height, feet, footprint, weight and angles, read 2026-12-23.
   */
  adjustableBench: {
    kind: "adjustable", back: 1.06, seat: 0.29, gap: 0.036, width: 0.3, height: 0.44,
    incline: 85, decline: 8, tilt: 30, pad: 0.05, axle: 0.02, tube: 0.07,
    backInset: 0.08, seatInset: 0.15, front: 0.33, rear: 1.06, frontFoot: 0.19, rearFoot: 0.66,
    prop: 0.42, propFoot: 0.5, mass: 52, padMass: 9,
  },
  /**
   * `loop` is the maker's band #4: 41 inches long, 1.75 wide and 0.18 thick, 65
   * pounds at twice its length. The other bands and all weights are authored.
   *
   * @reference https://www.roguefitness.com/rogue-monster-bands, band #4: length,
   *   width, thickness and resistance at 100 % stretch, read 2026-12-23.
   */
  resistanceBand: {
    loop: {
      kind: "loop", length: 1.0414, stretch: 1.5, width: 0.04445, thickness: 0.004572,
      opening: 0, mass: 0.4, pull: 289,
    },
    mini: {
      kind: "loop", length: 0.2, stretch: 0.35, width: 0.05, thickness: 0.001,
      opening: 0.12, mass: 0.03,
    },
    tube: {
      kind: "tube", length: 1.2, stretch: 0.9, diameter: 0.012, handleLength: 0.13,
      handleDiameter: 0.032, strap: 0.12, mass: 0.35, color: "#2f7d4f",
    },
  },
  /**
   * `crossover` is 2.39 m high, 3.81 m wide and 0.72 m deep, 340 kg with two
   * stacks of 197.5 pounds, a ratio of 2:1 and a slide from 7 to 76 inches.
   * `pulldown` is 2.21 m high and 1.067 m wide with a stack of 310 pounds and a
   * ratio of 1:1. The other figures are authored for the cases.
   *
   * @reference https://www.lifefitness.com/en-us/catalog/strength-training/cable-machines-functional-trainers/adjustable-cable-crossover,
   *   specifications of the adjustable cable crossover, read 2026-12-23.
   * @reference https://bellsofsteel.us/products/lat-pulldown-low-row-machine,
   *   specifications of the weight stack version, read 2026-12-23.
   */
  cableMachine: {
    column: CABLE_COLUMN,
    crossover: {
      ...CABLE_COLUMN, height: 2.39, width: 0.51, depth: 0.72, mass: 340, spacing: 3.3,
      stackMass: 89.6, low: 0.178, high: 1.93, hang: 0.15,
    },
    pulldown: {
      height: 2.21, width: 1.067, depth: 0.75, tube: 0.06, mass: 230,
      stackMass: 140.6, selected: 45, stackWidth: 0.3, stackDepth: 0.15, stackHeight: 0.9, ratio: 1,
      low: 2.05, high: 2.05, reach: 0.4, pulley: 0.12, cable: 0.006, hang: 0.2, draw: 1,
      handleLength: 1.2, handleDiameter: 0.028, hands: 0.9, hand: 0.1,
      seat: {
        height: 0.5, width: 0.4, depth: 0.35, thickness: 0.06, ahead: 0.35,
        knees: { rise: 0.24, ahead: 0.14, diameter: 0.12 },
      },
    },
    row: {
      height: 1.8, width: 0.7, depth: 0.75, tube: 0.06, mass: 170,
      stackMass: 90, selected: 40, stackWidth: 0.3, stackDepth: 0.15, stackHeight: 0.7, ratio: 1,
      low: 0.45, high: 0.45, reach: 0.5, pulley: 0.12, cable: 0.006, hang: 0.1, draw: 0.95,
      handleLength: 0.5, handleDiameter: 0.028, hands: 0.36, hand: 0.1,
      seat: {
        height: 0.35, width: 0.36, depth: 0.4, thickness: 0.06, ahead: 1,
        plates: { ahead: 0.36, rise: 0.3, width: 0.13, length: 0.3, thickness: 0.01, gap: 0.2, tilt: 20 },
      },
    },
  },
  dumbbell: { kind: "fixed", handle: 0.13, diameter: 0.03, squat: 0.8, mass: 8 },
  barbell: { grip: 0.6, hand: 0.1, load: 0 },
  /**
   * The 25 kg competition plate: 450 mm across, 58 mm thick, a 50.5 mm hole.
   *
   * @reference https://eleiko.com/equipment/plates/weightlifting/3085231-25-eleiko-iwf-weightlifting-competition-plate-25-kg,
   *   specifications of the 25 kg plate, read 2026-12-23.
   */
  weightPlate: { diameter: 0.45, thickness: 0.058, bore: 0.0505, mass: 25, material: "rubber", color: "#b3262e" },
  gripPlate: {
    diameter: 0.45, thickness: 0.035, bore: 0.0505, mass: 20, material: "iron",
    openings: { inner: 0.13, outer: 0.185, span: 50, rise: 25 },
  },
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
