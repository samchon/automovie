import { AutoMovieArchetypeNecktie } from "../../models/props/equipment/AutoMovieArchetypeNecktie";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { refusalCases } from "./internal/refusalCases";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const FILE = "src/executable/cases/necktieCases.ts";
const REFERENCE = AutoMovieArchetypeNecktie.REFERENCE;

const necktie = (changes: Partial<typeof REFERENCE.necktie> = {}) =>
  AutoMovieArchetypeNecktie.create({ location: { file: FILE, line: 15, column: 3 }, kind: "necktie", ...REFERENCE.necktie, ...changes }, 1);

const bowtie = (changes: Partial<typeof REFERENCE.bowtie> = {}) =>
  AutoMovieArchetypeNecktie.create({ location: { file: FILE, line: 18, column: 3 }, kind: "bowtie", ...REFERENCE.bowtie, ...changes }, 1);

/** What the necktie and bow tie promise. */
export const necktieCases: Readonly<Record<string, IArchetypeCase>> = {
  "necktie-tied": {
    create: () => necktie(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "length", ["wideBlade", "knot"]),
      spanPromise("x", "bladeWidth", ["wideBlade"]),
      spanPromise("x", "tailWidth", ["tail"]),
      {
        name: "the tail lies against the back of the blade",
        read: { type: "extent", along: "z", parts: ["wideBlade", "tail"] },
        equals: { read: { type: "dimension", id: "thickness" }, times: 2 },
      },
      facingPromise("wear", "y", 0),
      facingPromise("wideBlade", "z", 0),
      facingPromise("narrowBlade", "z", 180),
    ],
  },
  "necktie-loosened": {
    create: () => necktie(),
    state: travelEndState("knotDrop"),
    promises: [
      travelPromise("knotDrop"),
      {
        name: "the blade comes down with its knot",
        read: { type: "extent", along: "y", end: "min", parts: ["wideBlade"] },
        equals: { read: { type: "dimension", id: "knotDrop" }, times: -1 },
      },
    ],
  },
  "necktie-bowtie": {
    create: () => bowtie(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "wingSpan", ["leftWing", "rightWing"]),
      {
        name: "the band lies behind the wings",
        read: {
          type: "distance",
          from: { parts: ["leftWing", "rightWing"], align: { z: "min" } },
          to: { parts: ["band"], align: { z: "max" } },
          along: "z",
        },
        most: 1e-9,
      },
      facingPromise("wingLeft", "x", 0),
      facingPromise("wingRight", "x", 180),
    ],
  },
  "necktie-drop-past-its-stop": {
    create: () => necktie(),
    state: { knotDrop: 0.1 },
    refused: "Coordinate outside travel on knotDrop",
  },
  ...refusalCases(necktie, {
    "necktie-shorter-than-its-point": [{ length: 0.08 }, "The pointed blade ends below the knot."],
    "necktie-tail-wider-than-its-blade": [{ bladeWidth: 0.04 }, "The front blade is the wide one."],
  }),
  ...refusalCases(bowtie, {
    "necktie-bowtie-inside-its-knot": [{ wingSpan: 0.04 }, "The wings reach past the knot."],
  }),
};
