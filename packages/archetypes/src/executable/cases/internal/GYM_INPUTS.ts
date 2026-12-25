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
  stilt: { height: 0.65, width: 0.1, length: 0.27, poleDiameter: 0.05, platform: 0.03, mass: 2.5,
    // Authored: a strap over a shod instep and a cuff round a calf.
    strap: { width: 0.04, rise: 0.09, thickness: 0.004 },
    brace: { height: 0.32, diameter: 0.014, cuff: 0.13, cuffHeight: 0.06, wall: 0.004 },
  },
  tightrope: { height: 1.2, span: 8, diameter: 0.022, postRadius: 0.06, overhang: 0.1, mass: 87 },
  plyo: { height: 0.6, width: 0.7, depth: 0.55, mass: 19 },
  rhythmic: { mass: 0.41 },
  boxing: { width: 0.13 },
  ring: { postDiameter: 0.1, mass: 1100 },
  heavyBag: { height: 1.32, diameter: 0.35, mass: 45 },
  sled: { spacing: 0.5, base: 0.1, hand: 0.12, pole: 0.04, poleMass: 2.3 },
  woodenDummy: {
    height: 1.45, diameter: 0.21, shoulder: 1.3, arm: 0.3, leg: 0.635, mass: 35,
    upperDrop: 0.24, lowerDrop: 0.33, armRadius: 0.025, legRadius: 0.035,
    root: 0.06, tip: 0.12, kneeReach: 0.28,
    // Authored: two slats through the trunk, and arms that rattle in their mortises.
    mount: { span: 1.1, upper: 1.75, lower: 0.9, slat: 0.06, slatDepth: 0.03, post: 0.09 }, play: 3,
  },
  trampoline: { mass: 125, railRadius: 0.035, bedThickness: 0.01 },
  balanceBeam: { mass: 85 },
  unevenBars: { mass: 110 },
  springboard: { mass: 20 },
  bench: {
    length: 1.25, mass: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3,
  },
  /**
   * A bench of the sizes and angles its maker states: back pad 1.06 m, seat pad
   * 0.29 m, both 0.30 m wide with 0.036 m between them, 0.44 m high, 52 kg, feet
   * 0.19 and 0.66 m across a footprint 1.46 m long, back from 8 degrees down to
   * 85 up, seat up to 30. The other figures are authored for the case.
   *
   * @reference [REP Fitness AB-5200 2.0](https://dk.repfitness.com/products/ab-5200-2-0):
   *   pads, gap, height, feet, footprint, weight and angles.
   */
  adjustableBench: {
    back: 1.06, seat: 0.29, gap: 0.036, width: 0.3, height: 0.44,
    incline: 85, decline: 8, tilt: 30, pad: 0.05, axle: 0.02, tube: 0.07,
    backInset: 0.08, seatInset: 0.15, front: 0.33, rear: 1.06, frontFoot: 0.19, rearFoot: 0.66,
    prop: 0.42, propFoot: 0.5, mass: 52, padMass: 9,
  },
  /**
   * `loop` is the maker's band #4: 41 inches long, 1.75 wide and 0.18 thick, 65
   * pounds at twice its length. The other bands and all weights are authored.
   *
   * @reference [Rogue Monster Bands](https://www.roguefitness.com/rogue-monster-bands):
   *   band #4 length, width, thickness and resistance at 100 % stretch.
   */
  resistanceBand: {
    loop: {
      length: 1.0414, stretch: 1.5, width: 0.04445, thickness: 0.004572,
      opening: 0, mass: 0.4, pull: 289,
    },
    mini: {
      length: 0.2, stretch: 0.35, width: 0.05, thickness: 0.001,
      opening: 0.12, mass: 0.03,
    },
    tube: {
      length: 1.2, stretch: 0.9, diameter: 0.012, handleLength: 0.13,
      handleDiameter: 0.032, strap: 0.12, mass: 0.35, colors: { band: "#2f7d4f" },
    },
  },
  /**
   * `crossover` is 2.39 m high, 3.81 m wide and 0.72 m deep, 340 kg with two
   * stacks of 197.5 pounds, a ratio of 2:1 and a slide from 7 to 76 inches.
   * `pulldown` is 2.21 m high and 1.067 m wide with a stack of 310 pounds and a
   * ratio of 1:1. The other figures are authored for the cases.
   *
   * @reference [Life Fitness Adjustable Cable Crossover](https://www.lifefitness.com/en-us/catalog/strength-training/cable-machines-functional-trainers/adjustable-cable-crossover):
   *   specifications of the adjustable cable crossover.
   * @reference [Bells of Steel Lat Pulldown / Low Row](https://bellsofsteel.us/products/lat-pulldown-low-row-machine):
   *   specifications of the weight stack version.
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
  /**
   * `medicine` is the 14 pound ball of its maker, 14 inches across. The stability
   * ball's weight is authored.
   *
   * @reference [Rogue Medicine Balls](https://www.roguefitness.com/rogue-medicine-balls):
   *   diameter, weights and shell.
   */
  exerciseBall: {
    stability: { fill: "air", diameter: 0.65, mass: 1.2, material: "plastic" },
    medicine: { fill: "solid", diameter: 0.3556, mass: 6.35, material: "plastic" },
  },
  /**
   * `solid` is 6 inches across and 18 long, of foam of 2.8 pounds a cubic foot.
   *
   * @reference [Rogue High Density Foam Roller](https://www.roguefitness.com/rogue-high-density-foam-roller):
   *   sizes and density.
   */
  foamRoller: {
    solid: { length: 0.4572, diameter: 0.1524, mass: 0.374 },
    bored: { length: 0.33, diameter: 0.14, bore: 0.1, mass: 0.6, color: "#e07a2f" },
  },
  /**
   * 7 inches across, 0.35 pound each. The thicknesses are authored.
   *
   * @reference [American Barbell Floor Sliders](https://americanbarbell.com/collections/new-items/products/american-barbell-floor-sliders-pair):
   *   diameter and weight.
   */
  floorSlider: { diameter: 0.1778, thickness: 0.012, base: 0.004, mass: 0.159, underside: "plastic", topside: "foam" },
  /**
   * Handles 13.5 cm long and 3.2 cm thick, straps from 60 to 170 cm. The other
   * figures are authored.
   *
   * @reference [Decathlon Suspension Trainer](https://www.decathlon.co.za/p/309804-8679-suspension-trainer-blue-red.html):
   *   handle sizes and strap range.
   */
  suspensionTrainer: {
    height: 2.4, anchor: 0.25, length: 1.2, spread: 0.3, webbing: 0.03, yoke: 0.12,
    handleLength: 0.135, handleDiameter: 0.032, cradle: 0.16, mass: 1,
  },
  /**
   * 50 feet long, 1.5 inches thick, 25 pounds. The other figures are authored.
   *
   * @reference [Rogue Battle Rope](https://www.roguefitness.com/rogue-battle-rope):
   *   length, diameter and weight.
   */
  battleRope: {
    length: 15.24, diameter: 0.0381, mass: 11.34, height: 0.1, post: 0.12, spread: 0.5, slack: 0.8,
    hand: 0.19, handleDiameter: 0.042,
  },
  /**
   * 15.5 inches long, grips 2 inches thick and 6 long, a strap of 58.5 inches, 7
   * pounds. The middle, the strap's thickness and the clip are authored.
   *
   * @reference [Rogue Wrist Roller](https://www.roguefitness.com/rogue-wrist-roller):
   *   sizes and weight.
   */
  wristRoller: {
    length: 0.3937, diameter: 0.0508, hand: 0.1524, core: 0.04, strap: 1.4859, cord: 0.01, clip: 0.06, mass: 3.18,
  },
  /**
   * 54.5 inches long, 31.5 between sleeves of 10.5 by 1.96, a shaft of 28.5 mm, 30
   * pounds. The grips' lengths and slope are authored.
   *
   * @reference [Rogue Curl Bar](https://www.roguefitness.com/rogue-curl-bar):
   *   overall, between-sleeves, sleeve and shaft specifications.
   */
  curlBar: {
    between: 0.8001, collar: 0.0254, loadable: 0.2667, sleeve: 0.0498, diameter: 0.0285, mass: 13.6,
    middle: 0.1, inner: 0.13, outer: 0.13, camber: 0.045,
  },
  /**
   * 88.5 inches long and 28.5 wide, handles 1.34 inches thick and 25 apart, sleeves
   * of 16 by 1.91, 60 pounds. The other figures are authored.
   *
   * @reference [Rogue TB-2 Trap Bar](https://www.roguefitness.com/rogue-tb-2-trap-bar):
   *   overall, handle, sleeve and weight specifications.
   */
  trapBar: {
    between: 1.3843, collar: 0.0254, loadable: 0.4064, sleeve: 0.0485, mass: 27.2,
    width: 0.7239, flat: 0.5, tube: 0.038, spacing: 0.635, handleDiameter: 0.034, raise: 0.1,
  },
  /**
   * A tube 10 inches deep and 2 wide, and 9 pounds of weight. The other figures
   * are authored.
   *
   * @reference [Rogue Post Landmine](https://www.roguefitness.com/post-landmine):
   *   weight of the post landmine and sleeve of the Monster Landmine 2.0.
   */
  landmine: {
    plate: 0.3, plateThickness: 0.01, pivot: 0.09, stem: 0.03, arm: 0.06, bore: 0.0508, outer: 0.06,
    depth: 0.254, swing: 80, raise: 90, lower: 5, mass: 4.08,
  },
  /**
   * A slope of 45 degrees, a foot plate of 750 by 600 by 5 mm and an empty sled of
   * 45 kg. The other figures are authored.
   *
   * @reference [BLK BOX 45 Degree Plate Loaded Leg Press](https://www.blkboxfitness.com/en-us/products/blk-box-45-degree-plate-loaded-leg-press-machine):
   *   incline, foot plate and sled mass specifications.
   */
  legPress: {
    incline: 45, rail: 1.35, gauge: 0.5, low: 0.25, ahead: 0.05, start: 0.5, travel: 0.5, tube: 0.06,
    mass: 150, sledMass: 45, carriage: 0.3,
    seat: { height: 0.35, width: 0.45, depth: 0.35, thickness: 0.07 },
    back: { length: 0.75, thickness: 0.07, lean: 45 },
    plate: { width: 0.75, height: 0.6, thickness: 0.005 },
    pegs: { length: 0.3, diameter: 0.05, rise: 0.3 },
    holds: { spacing: 0.56, height: 0.45, length: 0.12, diameter: 0.032 },
  },
  /**
   * A frame 39 inches high, a seat pad of 22 by 17 by 2 inches and a back pad 15
   * long and 2 thick. The other figures are authored.
   *
   * @reference [Titan Fitness Leg Extension and Curl Machine](https://titan.fitness/products/leg-extension-curl-machine):
   *   frame height and pad dimensions.
   */
  leverMachine: {
    extension: {
      tube: 0.06, mass: 160,
      seat: { height: 0.55, width: 0.4318, depth: 0.5588, thickness: 0.0508 },
      back: { length: 0.381, thickness: 0.0508, lean: 15 },
      holds: { spacing: 0.5, height: 0.58, length: 0.12, diameter: 0.032 },
      pivot: { height: 0.5, ahead: 0.05 },
      lever: { arm: 0.35, spacing: 0.52, start: 15, travel: 75, way: "raise" },
      end: { type: "roller", diameter: 0.11 },
      stack: { mass: 90, selected: 40, width: 0.3, depth: 0.12, height: 0.5, rise: 0.3, behind: 0.95, top: 0.9906 },
    },
    proneCurl: {
      tube: 0.06, mass: 170,
      seat: { height: 0.55, width: 0.4318, depth: 1.3, thickness: 0.0508 },
      pivot: { height: 0.62, ahead: 0.03 },
      lever: { arm: 0.38, spacing: 0.52, start: 95, travel: 110, way: "raise" },
      end: { type: "roller", diameter: 0.11 },
      stack: { mass: 90, selected: 30, width: 0.3, depth: 0.12, height: 0.5, rise: 0.35, behind: 1.6, top: 0.9906 },
    },
    seatedCurl: {
      tube: 0.06, mass: 165,
      seat: { height: 0.55, width: 0.4318, depth: 0.5588, thickness: 0.0508 },
      back: { length: 0.381, thickness: 0.0508, lean: 15 },
      pivot: { height: 0.5, ahead: 0.05 },
      lever: { arm: 0.35, spacing: 0.56, start: 85, travel: 90, way: "lower" },
      end: { type: "roller", diameter: 0.11 },
      lap: { rise: 0.21, behind: 0.15, diameter: 0.11 },
      stack: { mass: 90, selected: 35, width: 0.3, depth: 0.12, height: 0.5, rise: 0.3, behind: 0.95, top: 0.9906 },
    },
    chestPress: {
      tube: 0.06, mass: 200,
      seat: { height: 0.5, width: 0.4318, depth: 0.4, thickness: 0.0508 },
      back: { length: 0.75, thickness: 0.0508, lean: 10 },
      pivot: { height: 1.9, ahead: -0.2 },
      lever: { arm: 0.9, spacing: 0.9, start: 5, travel: 30, way: "raise" },
      end: { type: "handles", length: 0.15, diameter: 0.032 },
      stack: { mass: 100, selected: 50, width: 0.3, depth: 0.12, height: 0.7, rise: 0.4, behind: 1, top: 1.6 },
    },
  },
  dumbbell: { handle: 0.13, diameter: 0.03, squat: 0.8, mass: 8 },
  barbell: { grip: 0.6, hand: 0.1, load: 0 },
  /**
   * The 25 kg competition plate: 450 mm across, 58 mm thick, a 50.5 mm hole.
   *
   * @reference [Eleiko IWF Weightlifting Competition Plate 25 kg](https://eleiko.com/equipment/plates/weightlifting/3085231-25-eleiko-iwf-weightlifting-competition-plate-25-kg):
   *   diameter, thickness and bore specifications of the 25 kg plate.
   */
  weightPlate: { diameter: 0.45, thickness: 0.058, bore: 0.0505, mass: 25, material: "rubber", color: "#b3262e" },
  gripPlate: {
    diameter: 0.45, thickness: 0.035, bore: 0.0505, mass: 20, material: "iron",
    openings: { inner: 0.13, outer: 0.185, span: 50, rise: 25 },
  },
  // The foot's width is authored.
  kettlebell: { diameter: 0.21, window: 0.12, base: 0.11 },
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
    // Authored: a heavy thin wheel behind the stem, and the room a rider needs to set it.
    flywheel: { diameter: 0.4, thickness: 0.02, ahead: 0.22, ratio: 4, mass: 17, stay: 0.01 },
    saddleSlide: { rise: 0.2, shift: 0.05 },
    barSlide: { rise: 0.15, shift: 0.04 },
  },
  rower: {
    handleWidth: 0.5, rail: 0.08, seatWidth: 0.3, seatDepth: 0.25, seatThickness: 0.05,
    reach: 0.9, plateWidth: 0.12, plateHeight: 0.28, plateThickness: 0.02, tilt: 40,
    grip: 0.032, footDepth: 0.06, caseWidth: 0.3, caseHeight: 0.5, caseDepth: 0.46,
    fan: { diameter: 0.4, thickness: 0.12 },
    handleRise: 0.35, handleInset: 0.48, plateInset: 0.55, plateGap: 0.04,
    seatTravel: 0.8, handleTravel: 1.1,
  },
  rope: { cable: "10ft", handle: "SR-1", mass: 0.15 },
  rack: {
    width: 1.1, height: 2, post: 0.06, hook: 0.08, lip: 0.02, barDiameter: 0.028, mass: 54,
  },
  pullUpBar: {
    gym: { kind: "gym", height: 2.2, length: 1.15, diameter: 0.031, upright: 0.03, mass: 27.5 },
    horizontalBar: { kind: "horizontalBar", upright: 0.04, mass: 60 },
  },
} as const;
