import { AutoMovieArchetypeBugle } from "../../music/AutoMovieArchetypeBugle";
import { AutoMovieArchetypeChoppingBlock } from "../../props/equipment/AutoMovieArchetypeChoppingBlock";
import { AutoMovieArchetypeCigarette } from "../../props/equipment/AutoMovieArchetypeCigarette";
import { AutoMovieArchetypeFireExtinguisher } from "../../props/equipment/AutoMovieArchetypeFireExtinguisher";
import { AutoMovieArchetypeToothbrush } from "../../props/equipment/AutoMovieArchetypeToothbrush";
import { AutoMovieArchetypeChopsticks } from "../../props/household/AutoMovieArchetypeChopsticks";
import { AutoMovieArchetypeLighter } from "../../props/household/AutoMovieArchetypeLighter";
import { AutoMovieArchetypeScissors } from "../../props/tool/AutoMovieArchetypeScissors";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** The model's lowest point is on the surface it is placed on. */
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
  times: number = 1,
): IArchetypePromise {
  return {
    name: `the model spans its ${dimension} along ${along}`,
    read: { type: "extent", along, ...(parts ? { parts } : {}) },
    equals: { read: { type: "dimension", id: dimension }, times },
    within: 1e-9,
  };
}

/** A site stands a share of one dimension along an axis from the origin. */
function placed(
  site: string,
  along: "z",
  dimension: string,
  times: number = 1,
): IArchetypePromise {
  return {
    name: `the ${site} is at its place along the ${dimension}`,
    read: { type: "distance", from: { at: {} }, to: { site }, along },
    equals: { read: { type: "dimension", id: dimension }, times },
    within: 1e-9,
  };
}

/** The facts that make each small hand-held thing right. */
export const pocketCases: Readonly<Record<string, IArchetypeCase>> = {
  "pocket-chopsticks": {
    create: () => ({
      success: true,
      value: AutoMovieArchetypeChopsticks.create(),
    }),
    promises: [
      spans("z", "length", ["lower"]),
      placed("grip", "z", "length", 1 / 3),
    ],
  },
  "pocket-chopping-block": {
    create: () => AutoMovieArchetypeChoppingBlock.create(),
    promises: [
      RESTING,
      spans("y", "height"),
      spans("x", "radius", undefined, 2),
    ],
  },
  "pocket-fire-extinguisher": {
    create: () => ({
      success: true,
      value: AutoMovieArchetypeFireExtinguisher.create(),
    }),
    promises: [
      RESTING,
      spans("x", "diameter", ["cylinder"]),
      {
        name: "nothing on the head rises above the extinguisher's height",
        read: { type: "extent", along: "y" },
        most: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
    ],
  },
  "pocket-lighter": {
    create: () => AutoMovieArchetypeLighter.create(),
    promises: [
      RESTING,
      spans("y", "length"),
      spans("x", "width", ["body"]),
      spans("z", "diameter", ["body"]),
    ],
  },
  "pocket-cigarette": {
    create: () => AutoMovieArchetypeCigarette.create(),
    promises: [
      RESTING,
      spans("z", "length"),
      spans("x", "diameter"),
      spans("z", "filter", ["filter"]),
    ],
  },
  "pocket-toothbrush": {
    create: () => AutoMovieArchetypeToothbrush.create(),
    promises: [RESTING, spans("z", "length"), spans("x", "width")],
  },
  "pocket-bugle": {
    create: () => AutoMovieArchetypeBugle.create(),
    // It lies on its side on the bell's rim.
    promises: [RESTING, spans("y", "bell")],
  },
  "pocket-scissors": {
    create: () => AutoMovieArchetypeScissors.create(),
    promises: [spans("z", "length"), placed("tip", "z", "blade")],
  },
};
