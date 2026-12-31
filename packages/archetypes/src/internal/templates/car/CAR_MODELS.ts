import type { IAutoMovieModelSource } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { ICarModels } from "./ICarModels";
import { RANGER_TYRES } from "./RANGER_TYRES";
import { TRANSIT_SOURCE } from "./TRANSIT_SOURCE";
import { TRANSIT_TYRES } from "./TRANSIT_TYRES";
import { noted } from "./noted";

const HONDA: IAutoMovieModelSource = {
  type: "several",
  sources: [
    { type: "web", title: "Honda UK, Jazz Hybrid specifications", address: "https://www.honda.co.uk/cars/new/jazz-hybrid/specifications.html" },
    { type: "web", title: "Honda UK, Civic Hybrid specifications", address: "https://www.honda.co.uk/cars/new/civic-hybrid/specifications.html" },
  ],
};

const JAZZ_BODY = { length: 4.089, width: 1.694, height: 1.526, wheelbase: 2.517 } as const;

const CIVIC_BODY = { length: 4.56, width: 1.802, height: 1.408, wheelbase: 2.734 } as const;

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
