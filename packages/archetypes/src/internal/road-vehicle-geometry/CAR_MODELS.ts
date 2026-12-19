import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { combine } from "../model-laws/combine";
import { CAR_CIVIC_BODY } from "./CAR_CIVIC_BODY";
import { CAR_HONDA_SOURCE } from "./CAR_HONDA_SOURCE";
import { CAR_JAZZ_BODY } from "./CAR_JAZZ_BODY";
import { CAR_RANGER_TYRES } from "./CAR_RANGER_TYRES";
import { CAR_TOYOTA_SOURCE } from "./CAR_TOYOTA_SOURCE";
import { CAR_TRANSIT_L1 } from "./CAR_TRANSIT_L1";
import { CAR_TRANSIT_L2_LENGTH } from "./CAR_TRANSIT_L2_LENGTH";
import { CAR_TRANSIT_LONG_SOURCE } from "./CAR_TRANSIT_LONG_SOURCE";
import { CAR_TRANSIT_NOSE } from "./CAR_TRANSIT_NOSE";
import { CAR_TRANSIT_SOURCE } from "./CAR_TRANSIT_SOURCE";
import { CAR_TRANSIT_TYRES } from "./CAR_TRANSIT_TYRES";
import type { ICarModels } from "./ICarModels";

/**
 * The read car models by class: each model's figures whole, the ranges a single
 * model's source states inside it, and the tyres a model is offered on, picked
 * as their own axis.
 *
 * A hatchback is one of the Jazz's grades (Elegance, Advance, Crosstar Advance,
 * Advance Sport) or the Civic's (Elegance, Sport, Advance), each with its own
 * body, tyre, lock-to-lock turns and kerb mass, read at Honda UK's
 * specification pages; a sedan the Corolla saloon (international) or the Camry,
 * secondary; a van the Transit Custom L1H1, read at Ford's specification, or
 * the L2H1, read at a dealer's guide, secondary, whose load length to the
 * bulkhead is the L1's lengthened by the 400 mm the L2's body is longer; a
 * pickup the 2025 Ranger SuperCrew 4x2 or 4x4, which differ in height, curb
 * weight and lift-in height (Ford's specification, p. 3). A tyre's outer
 * diameter is derived from its size (`AutoMovieArchetypeUnits.TYRE`). Where one model's source states
 * a range, as a grade's kerb mass over its options or a saloon's height over
 * its trims, the range is that model's band; nothing is drawn across two
 * models.
 */
export const CAR_MODELS: Readonly<ICarModels> = {
  figures: {
    hatchback: {
      jazzElegance: {
        ...CAR_JAZZ_BODY,
        wheelDiameter: AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeUnits.TYRE, { width: 185, aspect: 60, rim: 15 }),
        lockTurns: 2.51,
      },
      jazzAdvance: {
        ...CAR_JAZZ_BODY,
        wheelDiameter: AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeUnits.TYRE, { width: 185, aspect: 55, rim: 16 }),
        lockTurns: 2.35,
      },
      jazzCrosstarAdvance: {
        length: 4.105,
        width: 1.725,
        height: 1.526,
        wheelbase: 2.52,
        wheelDiameter: AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeUnits.TYRE, { width: 185, aspect: 60, rim: 16 }),
        lockTurns: 2.63,
      },
      jazzAdvanceSport: {
        ...CAR_JAZZ_BODY,
        wheelDiameter: AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeUnits.TYRE, { width: 185, aspect: 55, rim: 16 }),
        lockTurns: 2.35,
      },
      civicElegance: {
        ...CAR_CIVIC_BODY,
        wheelDiameter: AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeUnits.TYRE, { width: 215, aspect: 50, rim: 17 }),
        lockTurns: 2.3,
      },
      civicSport: {
        ...CAR_CIVIC_BODY,
        wheelDiameter: AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeUnits.TYRE, { width: 235, aspect: 40, rim: 18 }),
        lockTurns: 2.2,
        mass: 1503,
      },
      civicAdvance: {
        ...CAR_CIVIC_BODY,
        wheelDiameter: AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeUnits.TYRE, { width: 235, aspect: 40, rim: 18 }),
        lockTurns: 2.2,
      },
    },
    sedan: {
      corolla: { length: 4.63, width: 1.78, wheelbase: 2.7 },
      camry: { width: 1.84, height: 1.445, wheelbase: 2.82 },
    },
    van: {
      transitL1: CAR_TRANSIT_L1,
      transitL2: {
        length: CAR_TRANSIT_L2_LENGTH,
        frontOverhang: CAR_TRANSIT_NOSE,
        width: 2.032,
        height: 1.966,
        wheelbase: 3.5,
        loadLength: combine(
          [1, CAR_TRANSIT_L1.loadLength],
          [1, CAR_TRANSIT_L2_LENGTH],
          [-1, CAR_TRANSIT_L1.length],
        ),
      },
    },
    pickup: {
      ranger4x2: {
        height: 73.9 * AutoMovieArchetypeUnits.INCH,
        mass: 4203 * AutoMovieArchetypeUnits.POUND,
        bedFloor: 34.0 * AutoMovieArchetypeUnits.INCH,
      },
      ranger4x4: {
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
        `${CAR_HONDA_SOURCE}: Jazz Elegance kerb weight 1230-1247 kg`,
      ),
    },
    jazzAdvance: {
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1230,
        1247,
        `${CAR_HONDA_SOURCE}: Jazz Advance kerb weight 1230-1247 kg`,
      ),
    },
    jazzCrosstarAdvance: {
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1248,
        1253,
        `${CAR_HONDA_SOURCE}: Jazz Crosstar Advance kerb weight 1248-1253 kg`,
      ),
    },
    jazzAdvanceSport: {
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1242,
        1244,
        `${CAR_HONDA_SOURCE}: Jazz Advance Sport kerb weight 1242-1244 kg`,
      ),
    },
    civicElegance: {
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1445,
        1503,
        `${CAR_HONDA_SOURCE}: Civic Elegance kerb weight 1445-1503 kg`,
      ),
    },
    civicAdvance: {
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1461,
        1503,
        `${CAR_HONDA_SOURCE}: Civic Advance kerb weight 1461-1503 kg`,
      ),
    },
    corolla: {
      height: AutoMovieArchetypeBand.metres(
        1.435,
        1.455,
        `${CAR_TOYOTA_SOURCE}: the international saloon's height, 1,435-1,455 mm`,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1290,
        1430,
        `${CAR_TOYOTA_SOURCE}: saloon kerb weight 1,290-1,430 kg`,
        true,
      ),
    },
    camry: {
      length: AutoMovieArchetypeBand.metres(
        4.88,
        4.91,
        `${CAR_TOYOTA_SOURCE}: Camry length 4,880-4,910 mm`,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1480,
        1660,
        `${CAR_TOYOTA_SOURCE}: Camry curb weight 1,480-1,660 kg`,
        true,
      ),
    },
    transitL1: {
      height: AutoMovieArchetypeBand.metres(
        1.968,
        1.983,
        `${CAR_TRANSIT_SOURCE}: overall height 1,968-1,983 mm`,
      ),
    },
    transitL2: {
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1864,
        2283,
        `${CAR_TRANSIT_LONG_SOURCE}: kerbweight over the page's engine and trim rows, 1864-2283 kg`,
        true,
      ),
    },
  },
  tyres: {
    transitL1: CAR_TRANSIT_TYRES,
    transitL2: CAR_TRANSIT_TYRES,
    ranger4x2: CAR_RANGER_TYRES,
    ranger4x4: CAR_RANGER_TYRES,
  },
};
