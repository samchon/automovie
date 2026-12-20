import { ACCESSORY_INPUTS } from "./internal/ACCESSORY_INPUTS";
import { WEARABLE_INPUTS } from "./internal/WEARABLE_INPUTS";
import { AutoMovieArchetypeCyclingHelmet } from "../../models/props/equipment/AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeDiveMask } from "../../models/props/equipment/AutoMovieArchetypeDiveMask";
import { AutoMovieArchetypeScubaSet } from "../../models/props/equipment/AutoMovieArchetypeScubaSet";
import { AutoMovieArchetypeSnorkel } from "../../models/props/equipment/AutoMovieArchetypeSnorkel";
import { AutoMovieArchetypeSwimFin } from "../../models/props/equipment/AutoMovieArchetypeSwimFin";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** Some parts span one of the model's dimensions along one axis. */
function spans(
  along: "x" | "y" | "z",
  dimension: string,
  parts?: readonly string[],
  plus: number = 0,
): IArchetypePromise {
  return {
    name: `the model spans its ${dimension} along ${along}`,
    read: { type: "extent", along, ...(parts ? { parts } : {}) },
    equals: { read: { type: "dimension", id: dimension }, plus },
    within: 1e-9,
  };
}

/** A site lies on one face of a part along one axis. */
function onFace(
  name: string,
  site: string,
  part: string,
  along: "x" | "y" | "z",
  face: "min" | "max" | "center",
): IArchetypePromise {
  return {
    name,
    read: {
      type: "distance",
      from: {
        parts: [part],
        align:
          along === "x" ? { x: face } : along === "y" ? { y: face } : { z: face },
      },
      to: { site },
      along,
    },
    equals: 0,
    within: 1e-9,
  };
}

/** What follows `;` in a name whose bound stands in for a construction estimate. */
const ESTIMATE: string = "is a construction estimate no source states";

/** The facts that make each piece of diving and riding gear right. */
export const divingCases: Readonly<Record<string, IArchetypeCase>> = {
  "gear-dive-mask": {
    create: () =>
      AutoMovieArchetypeDiveMask.create({
        location: {
          file: "src/executable/cases/divingCases.ts",
          line: 57,
          column: 7,
        },
        ...WEARABLE_INPUTS.diveMask,
      }),
    promises: [
      spans("x", "width", ["lens"]),
      spans("y", "height"),
      {
        name: `the strap passes both sides of the lens; how far ${ESTIMATE}`,
        read: { type: "extent", parts: ["strap"], along: "x" },
        least: { read: { type: "dimension", id: "width" } },
      },
      {
        name: "the face seats 2 cm behind the lens, as the facade states",
        read: { type: "distance", from: { at: {} }, to: { site: "wear" }, along: "z" },
        equals: -0.02,
        within: 1e-9,
      },
    ],
  },
  "gear-snorkel": {
    create: () =>
      AutoMovieArchetypeSnorkel.create({
        location: {
          file: "src/executable/cases/divingCases.ts",
          line: 82,
          column: 7,
        },
        ...ACCESSORY_INPUTS.snorkel,
      }),
    promises: [
      {
        name: "the top stands the snorkel's length up",
        read: { type: "distance", from: { at: {} }, to: { site: "top" }, along: "y" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      onFace("the top stands plumb over the barrel", "top", "barrel", "x", "center"),
      {
        name: `the barrel stands clear beside the mouth; how far ${ESTIMATE}`,
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["barrel"], align: { x: "min" } },
          along: "x",
        },
        least: 0,
      },
    ],
  },
  "gear-swim-fin": {
    create: () =>
      AutoMovieArchetypeSwimFin.create({
        location: {
          file: "src/executable/cases/divingCases.ts",
          line: 105,
          column: 7,
        },
        ...WEARABLE_INPUTS.swimFin,
      }),
    promises: [
      spans("x", "width", ["blade"]),
      spans("z", "length", ["blade"]),
      {
        name: "the blade begins where the foot pocket ends",
        read: {
          type: "distance",
          from: { parts: ["pocket"], align: { z: "max" } },
          to: { parts: ["blade"], align: { z: "min" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "gear-scuba-set": {
    create: () =>
      AutoMovieArchetypeScubaSet.create({
        location: {
          file: "src/executable/cases/divingCases.ts",
          line: 131,
          column: 7,
        },
        ...WEARABLE_INPUTS.scubaSet,
      }),
    promises: [
      spans("y", "length", ["cylinder"]),
      spans("x", "diameter", ["cylinder"]),
      // The set hangs behind the diver: the jacket seats on the back.
      onFace("the jacket's back seats on the diver", "wear", "jacket", "z", "min"),
      {
        name: "the jacket's inside is 6 cm behind the plate, as the facade states",
        read: { type: "distance", from: { at: {} }, to: { site: "wear" }, along: "z" },
        equals: -0.06,
        within: 1e-9,
      },
      {
        name: "the mouth takes the second stage 5 cm above half the cylinder's length, as the facade states",
        read: { type: "distance", from: { at: {} }, to: { site: "regulator" }, along: "y" },
        equals: { read: { type: "dimension", id: "length" }, times: 0.5, plus: 0.05 },
        within: 1e-9,
      },
    ],
  },
  "gear-cycling-helmet": {
    create: () => AutoMovieArchetypeCyclingHelmet.create({ location: { file: "src/executable/cases/divingCases.ts", line: 135, column: 19 },  ...WEARABLE_INPUTS.helmet }, 1),
    promises: [
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
      onFace("the head seats under the dome, a shell below the top", "wear", "shell", "y", "min"),
      {
        name: "one hand takes each side of the shell",
        read: {
          type: "distance",
          from: { site: "hold" },
          to: { site: "brace" },
          along: "x",
        },
        least: 0.1,
        within: 1e-9,
      },
      {
        name: "the hand on the left side wall mirrors the hand on the right",
        read: { type: "distance", from: { at: {} }, to: { site: "brace" }, along: "x" },
        equals: {
          read: { type: "distance", from: { at: {} }, to: { site: "hold" }, along: "x" },
          times: -1,
        },
        within: 1e-9,
      },
    ],
  },
};
