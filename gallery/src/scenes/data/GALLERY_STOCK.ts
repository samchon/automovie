import { AutoMovieArchetypeHorse, AutoMovieArchetypeOx } from "@automovie/archetypes";

/** Installation choices shared by the parked cars and the moving studies. */
const CAR_CONTROLS = {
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

const HORSE_BASE = {
  body: AutoMovieArchetypeHorse.BODY,
  withersHeight: 1.72,
  girth: 2.04,
  mass: 640,
  saddleBehind: 0.45,
} as const;

const HORSE_SADDLE = {
  tack: "saddle",
  leadGrip: 0.3,
  reinGrip: 0.2,
  reinWidth: 0.015875,
  seatSize: 0.4318,
  saddleMass: 5.4,
  stirrupWidth: 0.12,
  /** Where no rider is named; `SceneBuild.stirrupDrop` fits it to one. */
  stirrupDrop: 0.675,
  swing: 35,
  segments: 6,
  letOut: 0.1,
  takeUp: 0.1,
  maneGrip: 0.03,
  maneRun: 0.2,
} as const;

const HORSE_HARNESS = {
  tack: "harness",
  breechingDrop: 0.0762,
  strap: 0.012,
  segments: 6,
  pad: { width: 0.24, thickness: 0.04, length: 0.3 },
  terret: { x: 0.08, rise: 0.06 },
  ring: 0.02,
  blinker: { height: 0.08, length: 0.1, along: 0.3 },
} as const;

/**
 * The cars and animals that several scenes place, each with its producer and the
 * sizes and fittings authored for the gallery. `SceneBuild.stock` places one.
 */
export const GALLERY_STOCK = {
  sedan: {
    producer: "createCar",
    kind: "sedan",
    params: {
      ...CAR_CONTROLS,
      model: "corolla",
      height: 1.445,
      mass: 1360,
      wheelDiameter: 0.632,
      frontOverhang: 0.9,
      steeringRatio: 16,
      bootSwing: 90,
    },
  },
  pickup: {
    producer: "createCar",
    kind: "pickup",
    params: {
      ...CAR_CONTROLS,
      model: "ranger4x2",
      tyre: "r17",
      steeringRatio: 16,
      bedDepth: 0.53,
      frontOverhang: 0.9,
    },
  },
  van: {
    producer: "createCar",
    kind: "van",
    params: { ...CAR_CONTROLS, model: "transitL1", tyre: "r16c" },
  },
  saddledHorse: { producer: "createHorse", params: { ...HORSE_BASE, ...HORSE_SADDLE } },
  harnessedHorse: { producer: "createHorse", params: { ...HORSE_BASE, ...HORSE_HARNESS } },
  bareHorse: { producer: "createHorse", params: { ...HORSE_BASE, tack: "bare" } },
  ox: { producer: "createOx", params: AutoMovieArchetypeOx.REFERENCE },
} as const;
