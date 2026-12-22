import { AutoMovieArchetypeHairTie } from "../../models/props/equipment/AutoMovieArchetypeHairTie";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { travelEndPromise } from "./internal/travelEndPromise";

const FILE = "src/executable/cases/hairTieCases.ts";
const REFERENCE = AutoMovieArchetypeHairTie.REFERENCE;

const tie = (kind: AutoMovieArchetypeHairTie.Kind) =>
  AutoMovieArchetypeHairTie.create({
    location: { file: FILE, line: 13, column: 3 },
    kind,
    ...REFERENCE[kind],
  });

/** What the elastic band and scrunchie promise. */
export const hairTieCases: Readonly<Record<string, IArchetypeCase>> = {
  "hairTie-elasticBand": {
    create: () => tie("elasticBand"),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "diameter"),
      spanPromise("z", "diameter"),
      facingPromise("wristWear", "y", 180),
    ],
  },
  "hairTie-scrunchie": {
    create: () => tie("scrunchie"),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "diameter"),
      spanPromise("z", "diameter"),
    ],
  },
  "hairTie-stretched": {
    create: () => tie("elasticBand"),
    state: { stretch: REFERENCE.elasticBand.stretch },
    promises: [
      travelEndPromise("stretch"),
      {
        name: "both sides draw apart by the stretch",
        read: { type: "extent", along: "x" },
        equals: {
          read: { type: "dimension", id: "diameter" },
          plus: { read: { type: "dimension", id: "stretch" }, times: 2 },
        },
      },
    ],
  },
  "hairTie-stretched-past-its-stop": {
    create: () => tie("elasticBand"),
    state: { stretch: 0.05 },
    refused: true,
  },
};
