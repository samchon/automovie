import { AutoMovieArchetypeHairTie } from "../../models/props/equipment/AutoMovieArchetypeHairTie";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const FILE = "src/executable/cases/hairTieCases.ts";
const REFERENCE = AutoMovieArchetypeHairTie.REFERENCE;

const tie = (
  kind: AutoMovieArchetypeHairTie.Kind,
  changes: Partial<Record<AutoMovieArchetypeHairTie.Dimension, number>> = {},
) =>
  AutoMovieArchetypeHairTie.create({
    location: { file: FILE, line: 18, column: 3 },
    kind,
    ...REFERENCE[kind],
    ...changes,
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
      facingPromise("wristWear", "y", 0),
      facingPromise("hairWear", "y", 180),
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
  // Its kind alone gives every size.
  "hairTie-scrunchie-by-kind": {
    create: () =>
      AutoMovieArchetypeHairTie.create({
        location: { file: FILE, line: 49, column: 7 },
        kind: "scrunchie",
      }),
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
      travelPromise("stretch"),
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
  "hairTie-own-sizes": {
    create: () =>
      tie("elasticBand", {
        diameter: 0.045,
        thickness: 0.006,
        stretch: 0.05,
        widest: 0.15,
        mass: 0.003,
      }),
    state: travelEndState("stretch"),
    promises: [
      travelPromise("stretch"),
      {
        name: "both sides draw apart by the stretch",
        read: { type: "extent", along: "x" },
        equals: 0.145,
        within: 1e-9,
      },
    ],
  },
  "hairTie-stretched-past-its-stop": {
    create: () => tie("elasticBand"),
    state: { stretch: 0.05 },
    faults: "Coordinate outside travel on stretch",
  },
  "hairTie-scrunchie-stretched": {
    create: () => tie("scrunchie"),
    state: travelEndState("stretch"),
    promises: [
      travelPromise("stretch"),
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
  ...faultyCases((change: Partial<Record<AutoMovieArchetypeHairTie.Dimension, number>>) => tie("elasticBand", change), {
    "hairTie-loop-all-band": [{ diameter: 0.01 }, "A loop has an opening inside its band."],
    "hairTie-stretched-too-wide": [{ stretch: 0.045 }, "A loop draws out no wider than its elastic gives."],
    "hairTie-stretched-past-its-elastic": [{ widest: 0.12 }, "A loop draws out no wider than its elastic gives."],
  }),
};
