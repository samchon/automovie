/**
 * Authored test installations. These values specify the vehicles exercised
 * here and are independent of the manufacturers' catalogue measurements.
 */
const CONTROLS = {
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
  hipAboveSeat: 0.0975,
} as const;

export const CAR_INPUTS = {
  sedan: {
    ...CONTROLS,
    frontOverhang: 0.9,
    steeringRatio: 16,
    lockTurns: 2.4,
    bootSwing: 90,
    wheelDiameter: 0.632,
    measurements: {
      corolla: { height: 1.445, mass: 1360 },
      camry: { length: 4.9, mass: 1580 },
    },
  },
  hatchback: {
    ...CONTROLS,
    frontOverhang: 0.84,
    steeringRatio: 16,
    bootSwing: 90,
  },
  van: {
    ...CONTROLS,
    lockTurns: 2.4,
    measurements: {
      transitL2: {
        mass: 2100, sideDoorHeight: 1.3, sideStep: 0.41,
        cargoFloor: 0.58, loadLength: 2.79,
      },
    },
  },
  pickup: {
    ...CONTROLS,
    lockTurns: 2.4,
    steeringRatio: 16,
    bedDepth: 0.53,
    frontOverhang: 0.9,
  },
} as const;
