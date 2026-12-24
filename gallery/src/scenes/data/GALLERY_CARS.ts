/** Installation choices shared by the parked cars and the moving studies. */
const controls = {
  drive: "left",
  steeringDiameter: 0.37,
  steeringAngle: 22,
  pedalTravel: 0.05,
  bonnetSwing: 52,
  recline: 28,
  bumpTravel: 0.075,
  droopTravel: 0.08,
  seatHeight: 0.28,
  pedalPlane: 60,
  seatAft: 0.85,
  // The hip joint of the design occupant above the cushion: about a thigh's radius.
  hipAboveSeat: 0.0975,
  lockTurns: 2.4,
} as const;

/** Authored gallery dimensions. The car declaration supplies catalogue values. */
export const GALLERY_CARS = {
  sedan: {
    ...controls,
    model: "corolla",
    height: 1.445,
    mass: 1360,
    wheelDiameter: 0.632,
    frontOverhang: 0.9,
    steeringRatio: 16,
    bootSwing: 90,
  },
  pickup: {
    ...controls,
    model: "ranger4x2",
    tyre: "r17",
    steeringRatio: 16,
    bedDepth: 0.53,
    frontOverhang: 0.9,
  },
  van: { ...controls, model: "transitL1", tyre: "r16c" },
} as const;
