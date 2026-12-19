import { AutoMovieArchetypeLaceUpShoe } from "../../models/props/equipment/AutoMovieArchetypeLaceUpShoe";
import { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** One contact's place from the origin along one axis. */
function placed(
  site: string,
  along: "x" | "y" | "z",
  bound: Pick<IArchetypePromise, "equals" | "least" | "most">,
): IArchetypePromise {
  return {
    name: `the ${site} contact is at its place along ${along}`,
    read: { type: "distance", from: { at: {} }, to: { site }, along },
    ...bound,
    within: 1e-9,
  };
}

/** A slender tool running from its butt at the origin to its working tip. */
function craft(
  kind: AutoMovieArchetypeCraftTool.Kind,
  held: number,
  ...more: IArchetypePromise[]
): IArchetypeCase {
  return {
    create: () => AutoMovieArchetypeCraftTool.create({ kind }),
    promises: [
      placed("tip", "z", { equals: { read: { type: "dimension", id: "length" } } }),
      placed("grip", "z", { equals: held / 2 }),
      {
        name: "the tool reaches its length from butt to tip",
        read: { type: "extent", along: "z" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      ...more,
    ],
  };
}

/** Open stage footwear: the foot goes in from the top and rests on the heel. */
function footwear(
  params: AutoMovieArchetypeStageFootwear.IParams,
): IArchetypeCase {
  return {
    create: () => AutoMovieArchetypeStageFootwear.create(params),
    promises: [
      {
        name: "the heel seat is the clear length behind the opening's toe end",
        read: {
          type: "distance",
          from: { site: "wear" },
          to: { site: "opening" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "length" }, plus: -0.015 },
        within: 1e-9,
      },
      {
        name: "the two heel holds clear the cavity on either side",
        read: {
          type: "distance",
          from: { site: "heelRight" },
          to: { site: "heelLeft" },
          along: "x",
        },
        least: { read: { type: "dimension", id: "width" } },
      },
    ],
  };
}

/** The facts of hand craft tools and worn footwear props. */
export const craftCases: Readonly<Record<string, IArchetypeCase>> = {
  "craft-paintbrush": craft("paintbrush", 0.12),
  "craft-baton": craft("baton", 0.04),
  "craft-needle": craft("needle", 0.01),
  "craft-knitting-needle": craft(
    "knittingNeedle",
    0.1,
    placed("stitch", "z", {
      equals: { read: { type: "dimension", id: "length" }, plus: -0.02 },
    }),
    placed("stitch", "y", {
      equals: { read: { type: "dimension", id: "radius" } },
    }),
  ),
  "craft-lace-up-shoe": {
    create: () => AutoMovieArchetypeLaceUpShoe.create({ length: 0.27 }),
    promises: [
      {
        name: "the shoe rests on its sole",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the stated length is the footprint's",
        read: { type: "extent", along: "z" },
        equals: 0.27,
        within: 1e-9,
      },
      placed("laceLeft", "x", { least: 0.005 }),
      placed("laceRight", "x", { most: -0.005 }),
    ],
  },
  "craft-stage-shoe": footwear({ kind: "shoe" }),
  "craft-stage-sock": footwear({ kind: "sock" }),
};
