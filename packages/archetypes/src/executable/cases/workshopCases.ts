import { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { AutoMovieArchetypeInfant } from "../../models/props/equipment/AutoMovieArchetypeInfant";
import { AutoMovieArchetypePotteryWheel } from "../../models/props/household/AutoMovieArchetypePotteryWheel";
import { AutoMovieArchetypeHandSaw } from "../../models/props/tool/AutoMovieArchetypeHandSaw";
import { AutoMovieArchetypeMop } from "../../models/props/tool/AutoMovieArchetypeMop";
import { AutoMovieArchetypeRake } from "../../models/props/tool/AutoMovieArchetypeRake";
import { AutoMovieArchetypeScrewdriver } from "../../models/props/tool/AutoMovieArchetypeScrewdriver";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** The model's lowest point is on the surface it stands on. */
const RESTING: IArchetypePromise = {
  name: "the model rests at height zero",
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: null, align: { y: "min" } },
    along: "y",
  },
  equals: 0,
  within: 1e-9,
};

/** Some parts span one of the model's dimensions along one axis. */
function spans(
  along: "x" | "y" | "z",
  dimension: string,
  parts?: readonly string[],
): IArchetypePromise {
  return {
    name: `the model spans its ${dimension} along ${along}`,
    read: { type: "extent", along, ...(parts ? { parts } : {}) },
    equals: { read: { type: "dimension", id: dimension } },
    within: 1e-9,
  };
}

/** A part's top is one of the model's dimensions above the floor. */
function tops(part: string, dimension: string): IArchetypePromise {
  return {
    name: `the ${part} reaches the ${dimension} above the floor`,
    read: {
      type: "distance",
      from: { at: {} },
      to: { parts: [part], align: { y: "max" } },
      along: "y",
    },
    equals: { read: { type: "dimension", id: dimension } },
    within: 1e-9,
  };
}

/** The facts that make each tool, hat and carried infant right. */
export const workshopCases: Readonly<Record<string, IArchetypeCase>> = {
  "workshop-garden-rake": {
    create: () => AutoMovieArchetypeRake.create(),
    promises: [RESTING, spans("y", "length"), spans("x", "width", ["head"])],
  },
  "workshop-hoe": {
    create: () => AutoMovieArchetypeRake.create({ kind: "hoe" }),
    promises: [
      // The blade hangs below the head it rests on.
      tops("handle", "length"),
      spans("x", "width", ["tines"]),
    ],
  },
  "workshop-mop": {
    create: () => AutoMovieArchetypeMop.create(),
    promises: [
      RESTING,
      spans("y", "length"),
      {
        name: "the upper hand is above the lower",
        read: {
          type: "distance",
          from: { site: "lowerGrip" },
          to: { site: "upperGrip" },
          along: "y",
        },
        least: 0.1,
        within: 1e-9,
      },
    ],
  },
  "workshop-screwdriver": {
    create: () => AutoMovieArchetypeScrewdriver.create(),
    promises: [RESTING, spans("y", "length")],
  },
  "workshop-hand-saw": {
    create: () => AutoMovieArchetypeHandSaw.create(),
    promises: [tops("blade", "length"), spans("y", "blade", ["blade"])],
  },
  "workshop-hat": {
    create: () => AutoMovieArchetypeHat.create(),
    promises: [
      RESTING,
      spans("y", "height"),
      spans("x", "width", ["brim"]),
      spans("x", "depth", ["crown"]),
    ],
  },
  "workshop-pottery-wheel": {
    create: () => ({
      success: true,
      value: AutoMovieArchetypePotteryWheel.create(),
    }),
    promises: [RESTING, tops("head", "height")],
  },
  "workshop-swaddled-infant": {
    create: () => AutoMovieArchetypeInfant.create(),
    promises: [
      RESTING,
      spans("y", "length"),
      spans("x", "head", ["head"]),
    ],
  },
};
