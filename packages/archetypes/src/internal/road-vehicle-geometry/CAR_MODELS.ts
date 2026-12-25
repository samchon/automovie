import type { IAutoMovieModelSource } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { noted } from "../authored-measures/noted";
import { CAR_CIVIC_BODY } from "./CAR_CIVIC_BODY";
import { CAR_JAZZ_BODY } from "./CAR_JAZZ_BODY";
import { CAR_RANGER_TYRES } from "./CAR_RANGER_TYRES";
import { CAR_TRANSIT } from "./CAR_TRANSIT";
import type { ICarModels } from "./ICarModels";

/** The hatchbacks, read at their maker's specification pages. */
const HONDA: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Honda UK, Jazz Hybrid specifications",
      address: "https://www.honda.co.uk/cars/new/jazz-hybrid/specifications.html",
    },
    {
      type: "web",
      title: "Honda UK, Civic Hybrid specifications",
      address: "https://www.honda.co.uk/cars/new/civic-hybrid/specifications.html",
    },
  ],
};

/**
 * The read car models by class: each model's figures whole, the ranges a single
 * model's source states inside it, and the tyres a model is offered on, picked
 * as their own axis.
 *
 * A hatchback is one of the Jazz's grades (Elegance, Advance, Crosstar Advance,
 * Advance Sport) or the Civic's (Elegance, Sport, Advance), each with its own
 * body, tyre, lock-to-lock turns and kerb mass, read at Honda UK's
 * specification pages. The saloons and the longer Transit require author
 * measurements where a complete row is unavailable. A
 * pickup the 2025 Ranger SuperCrew 4x2 or 4x4, which differ in height, curb
 * weight and lift-in height (Ford's specification, p. 3). A tyre's outer
 * diameter is the rim plus two sidewalls. Where one model's source states
 * a range, as a grade's kerb mass over its options or a saloon's height over
 * its trims, the range is that model's band; nothing is drawn across two
 * models.
 */
export const CAR_MODELS = {
  figures: {
    hatchback: {
      jazzElegance: {
        ...CAR_JAZZ_BODY,
        tyreWidth: 0.185,
        wheelDiameter: 15 * AutoMovieArchetypeUnits.INCH + 2 * 185 * AutoMovieArchetypeUnits.MILLIMETRE * 60 / 100,
        lockTurns: 2.51,
      },
      jazzAdvance: {
        ...CAR_JAZZ_BODY,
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
        ...CAR_JAZZ_BODY,
        tyreWidth: 0.185,
        wheelDiameter: 16 * AutoMovieArchetypeUnits.INCH + 2 * 185 * AutoMovieArchetypeUnits.MILLIMETRE * 55 / 100,
        lockTurns: 2.35,
      },
      civicElegance: {
        ...CAR_CIVIC_BODY,
        tyreWidth: 0.215,
        wheelDiameter: 17 * AutoMovieArchetypeUnits.INCH + 2 * 215 * AutoMovieArchetypeUnits.MILLIMETRE * 50 / 100,
        lockTurns: 2.3,
      },
      civicSport: {
        ...CAR_CIVIC_BODY,
        tyreWidth: 0.235,
        wheelDiameter: 18 * AutoMovieArchetypeUnits.INCH + 2 * 235 * AutoMovieArchetypeUnits.MILLIMETRE * 40 / 100,
        lockTurns: 2.2,
        mass: 1503,
      },
      civicAdvance: {
        ...CAR_CIVIC_BODY,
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
      transitL1: CAR_TRANSIT.l1,
      transitL2: CAR_TRANSIT.l2,
    },
    pickup: {
      // 48.2 inches between the wheelhouses of a body 75.5 inches wide.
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
    jazzElegance: {
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1230,
        1247,
        noted(HONDA, "Jazz Elegance kerb weight 1230-1247 kg"),
      ),
    },
    jazzAdvance: {
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1230,
        1247,
        noted(HONDA, "Jazz Advance kerb weight 1230-1247 kg"),
      ),
    },
    jazzCrosstarAdvance: {
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1248,
        1253,
        noted(HONDA, "Jazz Crosstar Advance kerb weight 1248-1253 kg"),
      ),
    },
    jazzAdvanceSport: {
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1242,
        1244,
        noted(HONDA, "Jazz Advance Sport kerb weight 1242-1244 kg"),
      ),
    },
    civicElegance: {
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1445,
        1503,
        noted(HONDA, "Civic Elegance kerb weight 1445-1503 kg"),
      ),
    },
    civicAdvance: {
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1461,
        1503,
        noted(HONDA, "Civic Advance kerb weight 1461-1503 kg"),
      ),
    },
    transitL1: {
      sideDoorHeight: AutoMovieArchetypeBand.value("m", 1.301, CAR_TRANSIT.source),
      sideStep: AutoMovieArchetypeBand.metres(0.393, 0.435, CAR_TRANSIT.source),
      cargoFloor: AutoMovieArchetypeBand.metres(0.575, 0.593, CAR_TRANSIT.source),
      height: AutoMovieArchetypeBand.metres(
        1.968,
        1.983,
        noted(CAR_TRANSIT.source, "overall height 1,968-1,983 mm"),
      ),
    },
  },
  tyres: {
    transitL1: CAR_TRANSIT.tyres,
    transitL2: CAR_TRANSIT.tyres,
    ranger4x2: CAR_RANGER_TYRES,
    ranger4x4: CAR_RANGER_TYRES,
  },
} satisfies Readonly<ICarModels>;
