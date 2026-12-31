import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelSource, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { CarColored, CarDimension, CarKind, ICarBuild, ICarClass, ICarLenses, ICarModels } from "./types";

const noted = (source: IAutoMovieModelSource, reads: string): IAutoMovieModelSource =>
  source.type === "web" ? { ...source, reads } : source;

const VEHICLE_LENS_LIGHT: Readonly<ICarLenses> = {
  head: { r: 0.8, g: 0.8, b: 0.8 },
  tail: { unlit: { r: 0.35, g: 0.01, b: 0.01 }, lit: { r: 1, g: 0.02, b: 0.01 } },
  indicator: { unlit: { r: 0.6, g: 0.2, b: 0.02 }, lit: { r: 1, g: 0.35, b: 0.02 } },
  share: { tail: 0.2, brake: 0.8 },
  roughness: 0.15,
};

/** Measured saloon and cabin standard readings, metres. */
export const CAR_READINGS = {
  rocker: 0.176,
  belt: 0.745,
  window: 0.413,
  rearDoor: 2.059,
  pillarSeat: 0.262,
  rearSeat: 0.203,
  doorAxle: 3.9921 - 3.4135,
  doorLead: 3.804 - 3.4135,
  doorSpan: 3.4135 - 2.2585,
  occupant: 0.381,
  foot: 0.254 / 2,
  ball: 0.203,
  wheelAft: 0.55,
  wheelHeight: 0.646,
} as const;

export const CAR_KINDS: readonly CarKind[] = ["sedan", "hatchback", "van", "pickup"];

export const CAR_UNITS: Readonly<Record<CarDimension, AutoMovieModelUnit>> = {
  length: "m",
  width: "m",
  height: "m",
  wheelbase: "m",
  wheelDiameter: "m",
  tyreWidth: "m",
  wheelInset: "m",
  frontWheelhouse: "m",
  rearWheelhouse: "m",
  wheelClearance: "m",
  floorHeight: "m",
  beltHeight: "m",
  bonnetDrop: "m",
  bumperTop: "m",
  windowHeight: "m",
  doorAxle: "m",
  frontDoor: "m",
  rearDoorAxle: "m",
  rearDoorCut: "degrees",
  rearWindowTravel: "m",
  pillarSeat: "m",
  rearSeatPillar: "m",
  rowPitch: "m",
  footwell: "m",
  occupantOffset: "m",
  footOffset: "m",
  footLength: "m",
  steeringAft: "m",
  steeringHeight: "m",
  latchPull: "m",
  hornPress: "m",
  buttonPress: "m",
  gearSwing: "degrees",
  parkingSwing: "degrees",
  seatHeight: "m",
  seatAft: "m",
  hipAboveSeat: "m",
  pedalPlane: "degrees",
  steeringDiameter: "m",
  steeringAngle: "degrees",
  steeringRatio: "",
  lockTurns: "",
  doorSwing: "degrees",
  pedalTravel: "m",
  bonnetSwing: "degrees",
  recline: "degrees",
  bumpTravel: "m",
  droopTravel: "m",
  bootSwing: "degrees",
  sideDoorWidth: "m",
  sideDoorHeight: "m",
  sideStep: "m",
  cargoFloor: "m",
  loadLength: "m",
  bedLength: "m",
  bedWidth: "m",
  bedDepth: "m",
  bedFloor: "m",
  frontOverhang: "m",
  mass: "kg",
};

export const REAR_DOOR_UNITS = {
  bedFront: "m",
  wheelRadius: "m",
  lipRadius: "m",
  archHeight: "m",
  jambAhead: "m",
  jambProjection: "m",
  jambRemainder: "m",
  jambRise: "m",
  cutHeight: "m",
  sillRise: "m",
  sillProjection: "m",
  sillRemainder: "m",
  sillAhead: "m",
  cornerRise: "m",
  cornerProjection: "m",
  cornerRemainder: "m",
  cornerAhead: "m",
  beltRise: "m",
  beltProjection: "m",
  beltRemainder: "m",
  beltAhead: "m",
} as const;

export const CAR_COLORS: Readonly<Record<CarColored, string>> = {
  body: "#3f6c8f",
  doors: "#355c7a",
  glass: "#a9c4d6",
  seats: "#6f7f93",
  metal: "#c9ccd1",
  trim: "#22262b",
  column: "#55595f",
  tyres: "#22262b",
  engine: "#55595f",
  buckleButtons: "#b3261e",
};

export const CAR_BODY_REFERENCE = {
  wheelInset: 0.02,
  wheelClearance: 0.04,
  floorHeight: 0.3,
  bonnetDrop: AutoMovieArchetypeMeasure.difference<never>(
    AutoMovieArchetypeMeasure.sum<never>([CAR_READINGS.rocker, CAR_READINGS.belt]),
    0.75,
  ),
  bumperTop: 0.5,
  windowHeight: CAR_READINGS.window,
  doorAxle: CAR_READINGS.doorAxle,
  footwell: AutoMovieArchetypeMeasure.difference<never>(
    AutoMovieArchetypeMeasure.sum<never>([CAR_READINGS.doorSpan, CAR_READINGS.doorLead]),
    CAR_READINGS.pillarSeat,
  ),
  occupantOffset: CAR_READINGS.occupant,
  footOffset: CAR_READINGS.foot,
  footLength: CAR_READINGS.ball,
  steeringAft: CAR_READINGS.wheelAft,
  steeringHeight: CAR_READINGS.wheelHeight,
  latchPull: 0.02,
  hornPress: 0.005,
  buttonPress: 0.003,
  gearSwing: 15,
  parkingSwing: 30,
} as const satisfies Readonly<Partial<Record<CarDimension, number | ReturnType<typeof AutoMovieArchetypeMeasure.difference<never>>>>>;

export const BASE_FALLBACK: Readonly<Partial<Record<CarDimension, number | ReturnType<typeof AutoMovieArchetypeMeasure.sum<never>>>>> = {
  length: 4.63,
  width: 1.78,
  height: 1.435,
  wheelbase: 2.7,
  wheelDiameter: 0.632,
  tyreWidth: 0.205,
  frontWheelhouse: 0.42,
  rearWheelhouse: 0.27,
  floorHeight: 0.3,
  beltHeight: AutoMovieArchetypeMeasure.sum<never>([CAR_READINGS.rocker, CAR_READINGS.belt]),
  frontDoor: CAR_READINGS.doorSpan,
  rearDoorAxle: 0.25,
  rearDoorCut: 45,
  rearWindowTravel: 0.1,
  pillarSeat: CAR_READINGS.pillarSeat,
  rearSeatPillar: CAR_READINGS.rearSeat,
  rowPitch: 0.85,
  seatHeight: 0.27,
  seatAft: 0.84,
  hipAboveSeat: 0.1,
  pedalPlane: 57,
  steeringDiameter: 0.37,
  steeringAngle: 22,
  steeringRatio: 14.5,
  lockTurns: 2.6,
  doorSwing: 68,
  pedalTravel: 0.08,
  bonnetSwing: 52,
  recline: 35,
  bumpTravel: 0.08,
  droopTravel: 0.08,
  bootSwing: 75,
  sideDoorWidth: 1.03,
  sideDoorHeight: 1.301,
  sideStep: 0.41,
  cargoFloor: 0.58,
  loadLength: 2.6,
  bedLength: 1.514,
  bedWidth: 1.585,
  bedDepth: 0.53,
  bedFloor: 0.86,
  frontOverhang: 0.9,
  mass: 1380,
};

export const CAR_CLASSES: Readonly<Record<CarKind, ICarClass>> = {
  sedan: {
    body: { rows: 2, rear: "lid" },
    sizes: {
      tyreWidth: 0.205,
      frontWheelhouse: 0.42,
      rearWheelhouse: 0.27,
      rearDoorAxle: AutoMovieArchetypeMeasure.difference<never>(
        AutoMovieArchetypeMeasure.difference<never>(2.835, CAR_READINGS.doorAxle),
        CAR_READINGS.rearDoor,
      ),
      rearDoorCut: 45,
      rearWindowTravel: 0.1,
    },
  },
  hatchback: {
    body: { rows: 2, rear: "hatch" },
    sizes: {
      frontWheelhouse: 0.44,
      rearWheelhouse: 0.3,
      frontDoor: 1.1,
      rearDoorAxle: 0.1,
      rearDoorCut: 45,
      rearWindowTravel: 0.06,
    },
  },
  van: {
    body: { rows: 1, rear: "room", slidingDoor: true },
    sizes: { frontWheelhouse: 0.44 },
  },
  pickup: {
    body: { rows: 2, rear: "bed" },
    sizes: {
      frontWheelhouse: 0.5,
      rearDoorCut: 15,
      rearWindowTravel: CAR_READINGS.window,
    },
  },
};

const HONDA: IAutoMovieModelSource = {
  type: "several",
  sources: [
    { type: "web", title: "Honda UK, Jazz Hybrid specifications", address: "https://www.honda.co.uk/cars/new/jazz-hybrid/specifications.html" },
    { type: "web", title: "Honda UK, Civic Hybrid specifications", address: "https://www.honda.co.uk/cars/new/civic-hybrid/specifications.html" },
  ],
};

const TRANSIT_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "Ford Transit Custom 2023 technical specification, L1H1 van, p. 3",
  address: "https://www.fordpers.be/content/documents/news/2023/2023_10_09_transit_custom_2023_technical_specification_eu.pdf",
};

const RANGER_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "2025 Ford Ranger technical specifications, SuperCrew 4x2 and 4x4",
  address: "https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025_Ford_Ranger_Technical_Specifications.pdf",
};

const JAZZ_BODY = { length: 4.089, width: 1.694, height: 1.526, wheelbase: 2.517 } as const;
const CIVIC_BODY = { length: 4.56, width: 1.802, height: 1.408, wheelbase: 2.734 } as const;

const TRANSIT_TYRES = {
  r16c: {
    tyreWidth: 0.215,
    wheelDiameter: 16 * AutoMovieArchetypeUnits.INCH + 2 * 215 * AutoMovieArchetypeUnits.MILLIMETRE * 65 / 100,
  },
  r17c: {
    tyreWidth: 0.215,
    wheelDiameter: 17 * AutoMovieArchetypeUnits.INCH + 2 * 215 * AutoMovieArchetypeUnits.MILLIMETRE * 60 / 100,
  },
} as const;

const RANGER_TYRES = {
  r17: {
    tyreWidth: 0.255,
    wheelDiameter: 17 * AutoMovieArchetypeUnits.INCH + 2 * 255 * AutoMovieArchetypeUnits.MILLIMETRE * 70 / 100,
  },
  r18: {
    tyreWidth: 0.255,
    wheelDiameter: 18 * AutoMovieArchetypeUnits.INCH + 2 * 255 * AutoMovieArchetypeUnits.MILLIMETRE * 65 / 100,
  },
} as const;

export const CLASS_TYRES: Readonly<Partial<Record<CarKind | "own", Readonly<Record<string, Readonly<Partial<Record<CarDimension, number>>>>>>>> = {
  van: TRANSIT_TYRES,
  pickup: RANGER_TYRES,
};

export const CAR_BANDS_SHARED: Readonly<Record<"doorSwing", IAutoMovieModelBand>> = {
  doorSwing: AutoMovieArchetypeDraw.band("degrees", 60, 70, {
    type: "web",
    title: "US patent 6817062 B2",
    address: "https://patents.google.com/patent/US6817062B2/en",
    reads: "a door hinge whose full opening is set at about 60 to 70 degrees",
  }),
};

const PASSENGER_BANDS: Readonly<Record<"seatHeight", IAutoMovieModelBand>> = {
  seatHeight: AutoMovieArchetypeDraw.band("m", 0.127, 0.405, {
    type: "web",
    title: "SAE J1100 (2001)",
    address: "https://archive.org/stream/gov.law.sae.j1100.2001/sae.j1100.2001_djvu.txt",
    reads: "class A seat height H30, 127 to 405 mm",
  }),
};

export const CAR_BANDS: Readonly<Record<CarKind, Readonly<Partial<Record<CarDimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>> = {
  hatchback: { ...CAR_BANDS_SHARED, ...PASSENGER_BANDS },
  sedan: { ...CAR_BANDS_SHARED, ...PASSENGER_BANDS },
  van: {
    ...CAR_BANDS_SHARED,
    steeringRatio: AutoMovieArchetypeDraw.value("", 15.7, noted(TRANSIT_SOURCE, "ratio 15.7:1")),
    sideDoorWidth: AutoMovieArchetypeDraw.value("m", 1.03, noted(TRANSIT_SOURCE, "side door aperture width")),
  },
  pickup: {
    ...CAR_BANDS_SHARED,
    length: AutoMovieArchetypeDraw.value("m", 210.6 * AutoMovieArchetypeUnits.INCH, RANGER_SOURCE),
    width: AutoMovieArchetypeDraw.value("m", 75.5 * AutoMovieArchetypeUnits.INCH, noted(RANGER_SOURCE, "width excluding mirrors")),
    wheelbase: AutoMovieArchetypeDraw.value("m", 128.7 * AutoMovieArchetypeUnits.INCH, RANGER_SOURCE),
    bedLength: AutoMovieArchetypeDraw.value("m", 59.6 * AutoMovieArchetypeUnits.INCH, noted(RANGER_SOURCE, "cargo bed length at floor")),
    bedWidth: AutoMovieArchetypeDraw.value("m", 62.4 * AutoMovieArchetypeUnits.INCH, noted(RANGER_SOURCE, "maximum width inside the box")),
  },
};

export const CAR_MODELS: ICarModels = {
  figures: {
    hatchback: {
      jazzElegance: {
        ...JAZZ_BODY,
        tyreWidth: 0.185,
        wheelDiameter: 15 * AutoMovieArchetypeUnits.INCH + 2 * 185 * AutoMovieArchetypeUnits.MILLIMETRE * 60 / 100,
        lockTurns: 2.51,
      },
      jazzAdvance: {
        ...JAZZ_BODY,
        tyreWidth: 0.185,
        wheelDiameter: 16 * AutoMovieArchetypeUnits.INCH + 2 * 185 * AutoMovieArchetypeUnits.MILLIMETRE * 55 / 100,
        lockTurns: 2.35,
      },
      jazzCrosstarAdvance: {
        length: 4.105,
        width: 1.725,
        tyreWidth: 0.185,
        height: 1.526,
        wheelbase: 2.52,
        wheelDiameter: 16 * AutoMovieArchetypeUnits.INCH + 2 * 185 * AutoMovieArchetypeUnits.MILLIMETRE * 60 / 100,
        lockTurns: 2.63,
      },
      jazzAdvanceSport: {
        ...JAZZ_BODY,
        tyreWidth: 0.185,
        wheelDiameter: 16 * AutoMovieArchetypeUnits.INCH + 2 * 185 * AutoMovieArchetypeUnits.MILLIMETRE * 55 / 100,
        lockTurns: 2.35,
      },
      civicElegance: {
        ...CIVIC_BODY,
        tyreWidth: 0.215,
        wheelDiameter: 17 * AutoMovieArchetypeUnits.INCH + 2 * 215 * AutoMovieArchetypeUnits.MILLIMETRE * 50 / 100,
        lockTurns: 2.3,
      },
      civicSport: {
        ...CIVIC_BODY,
        tyreWidth: 0.235,
        wheelDiameter: 18 * AutoMovieArchetypeUnits.INCH + 2 * 235 * AutoMovieArchetypeUnits.MILLIMETRE * 40 / 100,
        lockTurns: 2.2,
        mass: 1503,
      },
      civicAdvance: {
        ...CIVIC_BODY,
        tyreWidth: 0.235,
        wheelDiameter: 18 * AutoMovieArchetypeUnits.INCH + 2 * 235 * AutoMovieArchetypeUnits.MILLIMETRE * 40 / 100,
        lockTurns: 2.2,
      },
    },
    sedan: {
      corolla: { length: 4.63, width: 1.78, wheelbase: 2.7 },
      camry: { width: 1.84, height: 1.445, wheelbase: 2.82 },
    },
    van: {
      transitL1: {
        length: 5.05,
        width: 2.032,
        wheelbase: 3.1,
        frontOverhang: 0.958,
        mass: 1892,
        loadLength: 2.394,
        rearWheelhouse: (2.032 - 1.392) / 2,
      },
      transitL2: {
        length: 5.45,
        width: 2.032,
        height: 1.966,
        wheelbase: 3.5,
        frontOverhang: 0.958,
        rearWheelhouse: (2.032 - 1.392) / 2,
      },
    },
    pickup: {
      ranger4x2: {
        rearWheelhouse: (75.5 - 48.2) / 2 * AutoMovieArchetypeUnits.INCH,
        height: 73.9 * AutoMovieArchetypeUnits.INCH,
        mass: 4203 * AutoMovieArchetypeUnits.POUND,
        bedFloor: 34.0 * AutoMovieArchetypeUnits.INCH,
      },
      ranger4x4: {
        rearWheelhouse: (75.5 - 48.2) / 2 * AutoMovieArchetypeUnits.INCH,
        height: 74.4 * AutoMovieArchetypeUnits.INCH,
        mass: 4415 * AutoMovieArchetypeUnits.POUND,
        bedFloor: 34.7 * AutoMovieArchetypeUnits.INCH,
      },
    },
  },
  ranges: {
    jazzElegance: { mass: AutoMovieArchetypeDraw.band("kg", 1230, 1247, noted(HONDA, "Jazz Elegance kerb weight 1230-1247 kg")) },
    jazzAdvance: { mass: AutoMovieArchetypeDraw.band("kg", 1230, 1247, noted(HONDA, "Jazz Advance kerb weight 1230-1247 kg")) },
    jazzCrosstarAdvance: { mass: AutoMovieArchetypeDraw.band("kg", 1248, 1253, noted(HONDA, "Jazz Crosstar Advance kerb weight 1248-1253 kg")) },
    jazzAdvanceSport: { mass: AutoMovieArchetypeDraw.band("kg", 1242, 1244, noted(HONDA, "Jazz Advance Sport kerb weight 1242-1244 kg")) },
    civicElegance: { mass: AutoMovieArchetypeDraw.band("kg", 1445, 1503, noted(HONDA, "Civic Elegance kerb weight 1445-1503 kg")) },
    civicAdvance: { mass: AutoMovieArchetypeDraw.band("kg", 1461, 1503, noted(HONDA, "Civic Advance kerb weight 1461-1503 kg")) },
    transitL1: {
      sideDoorHeight: AutoMovieArchetypeDraw.value("m", 1.301, TRANSIT_SOURCE),
      sideStep: AutoMovieArchetypeDraw.band("m", 0.393, 0.435, TRANSIT_SOURCE),
      cargoFloor: AutoMovieArchetypeDraw.band("m", 0.575, 0.593, TRANSIT_SOURCE),
      height: AutoMovieArchetypeDraw.band("m", 1.968, 1.983, noted(TRANSIT_SOURCE, "overall height 1,968-1,983 mm")),
    },
  },
  tyres: {
    transitL1: TRANSIT_TYRES,
    transitL2: TRANSIT_TYRES,
    ranger4x2: RANGER_TYRES,
    ranger4x4: RANGER_TYRES,
  },
};

export const CAR_BUILD: Readonly<ICarBuild> = {
  sheet: { skin: 0.04, liner: 0.01, lip: 0.03, roof: 0.04, bumper: 0.12, floor: 0.12, pane: 0.005, wall: 0.065, rear: 0.04, partition: 0.04, bed: 0.06 },
  lamps: {
    margin: 0.03,
    proud: 0.005,
    head: { width: 0.3, height: 0.6 },
    front: 0.07,
    rear: { width: 0.2, height: 0.12, below: 0.1, indicator: 0.05 },
    beam: { intensity: 15000, range: 80, cone: 30, full: 8 },
    lenses: VEHICLE_LENS_LIGHT,
  },
  bonnet: { lid: 0.03, inset: 0.02, perch: 0.25 },
  engine: { width: 0.7, height: 0.7, gap: 0.05 },
  pillar: { radius: 0.03, inset: 0.07, lean: 0.35 },
  wiper: {
    pivots: { driver: 0.95, passenger: 0 },
    foot: 0.06,
    wide: 0.85,
    high: 0.85,
    spindle: 0.012,
    arm: 0.006,
    blade: { radius: 0.006, gap: 0.001, from: 0.2, held: 0.6 },
    sweep: 88,
  },
  hub: { cap: 0.01, share: 1.6, width: 0.05 },
  door: { panel: 0.06, skin: 0.02, glass: 0.01, inset: 0.03, gap: 0.005, rebate: 0.01, rod: 0.01, pocket: { depth: 0.045, height: 0.064 } },
  handle: { drop: 0.08, aft: 0.14, length: 0.12 },
  sliding: { panel: 0.055, seal: { thickness: 0.01, lap: 0.02 }, release: 0.0035, groove: 0.05, arm: { depth: 0.063, height: 0.03, length: 0.06 } },
  cargoHandle: { mount: 0.02, depth: 0.045, standoff: 0.035 },
  opening: { cargoDoors: 180, tailgate: 90 },
  boot: { sedanLid: 0.03, hatchLid: 0.04, inset: 0.02, load: 0.1 },
  seat: { width: 0.5, depth: 0.48, cushion: 0.12, backHeight: 0.6, backDepth: 0.1, offset: 0.1, gap: 0.01, besideWheelhouse: 0.01, besideReel: 0.12 },
  steering: { rim: 0.03, spoke: 0.008, column: 0.02, length: 0.3 },
  horn: { hub: 0.05, back: 0.02, face: 0.008, pad: 0.055, thickness: 0.02, room: 0.002 },
  stalk: { radius: 0.007, behind: 0.06, root: 0.018, tip: 0.14, grip: 0.04, swing: 10 },
  shroud: { width: 0.17, depth: 0.1, far: 0.22, near: 0.1 },
  ignition: { radius: 0.018, x: -0.06, z: -0.028, length: 0.027, turn: 90 },
  pedal: { accelerator: { width: 0.05, depth: 0.08 }, foot: { width: 0.07, depth: 0.06 }, thickness: 0.01, stem: 0.008, guide: 0.014, bore: 0.0095, clear: 0.075, held: 0.03, past: 0.005, stay: 0.01 },
  console: { width: 0.16, height: 0.3, length: 0.6, ahead: 0.15 },
  gear: { radius: 0.012, height: 0.16, ahead: 0.15, knob: 0.025, knobLength: 0.05 },
  parking: { radius: 0.01, beside: 0.05, behind: 0.15, rise: 0.09, ahead: 0.05, sleeve: 0.016, sleeveStart: 0.5, grip: 0.1, button: [0.028, 0.008, 0.024], holds: 0.3 },
  mirror: { width: 0.235, height: 0.06, glass: 0.004, housing: [0.25, 0.075, 0.025], ahead: 0.35, below: 0.12, stem: 0.006 },
  doorMirror: { width: 0.145, height: 0.105, glass: 0.004, housing: [0.16, 0.12, 0.07], outside: 0.14, behind: 0.12, arm: 0.015, root: 0.03 },
  latch: { thickness: 0.01, height: 0.022, length: 0.09, drop: 0.18, ahead: 0.6, stemAhead: 0.035, stem: 0.0045, cup: 0.012, bore: 0.0055, foot: 0.004, held: 0.006, off: 0.009, release: 0.5 },
  belt: {
    inside: 0.035,
    clear: 0.04,
    aheadPillar: 0.035,
    aheadPartition: 0.07,
    guideHeight: 0.9,
    rest: 0.2,
    reel: [0.044, 0.08, 0.06],
    guide: [0.02, 0.05, 0.06],
    lower: [0.04, 0.05, 0.008],
    buckle: { width: 0.035, depth: 0.05, height: 0.07 },
    fit: 0.001,
    button: { x: 0.011, width: 0.008, height: 0.02, depth: 0.03, press: 0.002 },
    stalk: 0.008,
    front: { ahead: 0.12, beside: 0.0225, below: 0.02 },
    rear: { apart: 0.15, ahead: 0.06, above: 0.01, sunk: 0.03 },
  },
  density: { glass: 4.14, cloth: 0.494, metal: 8.64, tyre: 0.876, engine: 2.59 },
};

export const CAR_REFERENCE = {
  sedan: {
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
    frontOverhang: 0.9,
    steeringRatio: 16,
    lockTurns: 2.4,
    bootSwing: 90,
    wheelDiameter: 0.632,
    measurements: { corolla: { height: 1.445, mass: 1360 }, camry: { length: 4.9, mass: 1580 } },
  },
  hatchback: {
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
    frontOverhang: 0.84,
    steeringRatio: 16,
    bootSwing: 90,
  },
  van: {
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
    lockTurns: 2.4,
    measurements: {
      transitL2: { mass: 2100, sideDoorHeight: 1.3, sideStep: 0.41, cargoFloor: 0.58, loadLength: 2.79 },
    },
  },
  pickup: {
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
    lockTurns: 2.4,
    steeringRatio: 16,
    bedDepth: 0.53,
    frontOverhang: 0.9,
  },
} as const;

export const SEATBELT_TONGUE_REF = {
  thickness: 0.0025,
  bladeWidth: 0.022,
} as const;
