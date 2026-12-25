import { AutoMovieArchetypeNecktie } from "../../models/props/equipment/AutoMovieArchetypeNecktie";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const REFERENCE = AutoMovieArchetypeNecktie.REFERENCE;

const necktie = (changes: Partial<typeof REFERENCE.necktie> = {}) =>
  AutoMovieArchetypeNecktie.create({ kind: "necktie", ...REFERENCE.necktie, ...changes }, 1);

const bowtie = (changes: Partial<typeof REFERENCE.bowtie> = {}) =>
  AutoMovieArchetypeNecktie.create({ kind: "bowtie", ...REFERENCE.bowtie, ...changes }, 1);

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
      facingPromise("leftWingGrip", "x", 0),
      facingPromise("rightWingGrip", "x", 180),
    ],
  },
  "necktie-drop-past-its-stop": {
    create: () => necktie(),
    state: { knotDrop: 0.1 },
    faults: "Coordinate outside travel on knotDrop",
  },
  "necktie-wide-loosened": {
    create: () => necktie({ length: 0.62, bladeWidth: 0.095, tailWidth: 0.04, knotDrop: 0.12, knotSize: 0.06, knotBase: 0.022, tailRise: 0.15, collarRadius: 0.07, thickness: 0.003, mass: 0.09 }),
    state: travelEndState("knotDrop"),
    promises: [
      travelPromise("knotDrop"),
      MASS_PROMISE,
      spanPromise("x", "bladeWidth", ["wideBlade"]),
      spanPromise("x", "tailWidth", ["tail"]),
      spanPromise("x", "knotSize", ["knot"]),
      {
        name: "the blade comes down by the stated drop",
        read: { type: "extent", along: "y", end: "min", parts: ["wideBlade"] },
        equals: -0.12,
      },
      {
        name: "the shorter tail ends where its author states, less the drop",
        read: { type: "extent", along: "y", end: "min", parts: ["tail"] },
        equals: 0.03,
      },
      {
        name: "the fingers pinch the knot at its mean width",
        read: { type: "size", site: "knot", of: "aperture" },
        equals: 0.041,
        within: 1e-9,
      },
    ],
  },
  "necktie-small-bowtie": {
    create: () => bowtie({ wingSpan: 0.1, wingHeight: 0.045, knotSize: 0.02, knotHeight: 0.03, wingNeck: 0.015, collarRadius: 0.06, thickness: 0.003, mass: 0.02 }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "wingSpan", ["leftWing", "rightWing"]),
      spanPromise("y", "wingHeight", ["leftWing"]),
      spanPromise("y", "knotHeight", ["knot"]),
    ],
  },
  ...faultyCases(necktie, {
    "necktie-knot-wider-at-the-blades": [{ knotBase: 0.06 }, "The knot narrows toward the blades."],
    "necktie-shorter-than-its-point": [{ length: 0.08 }, "The pointed blade ends below the knot."],
    "necktie-tail-inside-its-knot": [{ tailRise: 0.51 }, "The tail ends below the knot."],
    "necktie-tail-wider-than-its-blade": [{ bladeWidth: 0.04 }, "The front blade is the wide one."],
  }),
  ...faultyCases(bowtie, {
    "necktie-bowtie-knot-lower-than-its-wings": [{ wingNeck: 0.04 }, "The knot gathers the wings."],
    "necktie-bowtie-knot-taller-than-its-wings": [{ knotHeight: 0.07 }, "The bow lies on its wings and not on its knot."],
    "necktie-bowtie-inside-its-knot": [{ wingSpan: 0.02 }, "The wings reach past the knot."],
  }),
};
