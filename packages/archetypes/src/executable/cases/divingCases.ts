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

/** A site stands a fixed length from the origin along one axis. */
function placed(
  site: string,
  along: "x" | "y" | "z",
  length: number,
): IArchetypePromise {
  return {
    name: `the ${site} is ${length} m from the origin along ${along}`,
    read: { type: "distance", from: { at: {} }, to: { site }, along },
    equals: length,
    within: 1e-9,
  };
}

/** A site stands a share of one dimension up the model, shifted by a length. */
function stands(
  site: string,
  dimension: string,
  times: number,
  plus: number,
): IArchetypePromise {
  return {
    name: `the ${site} stands at its place up the ${dimension}`,
    read: { type: "distance", from: { at: {} }, to: { site }, along: "y" },
    equals: { read: { type: "dimension", id: dimension }, times, plus },
    within: 1e-9,
  };
}

/** The facts that make each piece of diving and riding gear right. */
export const divingCases: Readonly<Record<string, IArchetypeCase>> = {
  "gear-dive-mask": {
    create: () => AutoMovieArchetypeDiveMask.create(),
    promises: [
      spans("x", "width", ["lens"]),
      spans("y", "height"),
      // The strap passes both sides of the lens.
      spans("x", "width", undefined, 0.04),
      placed("wear", "z", -0.02),
    ],
  },
  "gear-snorkel": {
    create: () => AutoMovieArchetypeSnorkel.create(),
    promises: [
      stands("top", "length", 1, 0),
      placed("top", "x", 0.04),
    ],
  },
  "gear-swim-fin": {
    create: () => AutoMovieArchetypeSwimFin.create(),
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
    create: () => AutoMovieArchetypeScubaSet.create(),
    promises: [
      spans("y", "length", ["cylinder"]),
      spans("x", "diameter", ["cylinder"]),
      // The set hangs behind the diver: the jacket seats on the back.
      placed("wear", "z", -0.06),
      stands("regulator", "length", 0.5, 0.05),
    ],
  },
  "gear-cycling-helmet": {
    create: () => AutoMovieArchetypeCyclingHelmet.create(),
    promises: [
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
      stands("wear", "height", 1, -0.02),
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
    ],
  },
};
