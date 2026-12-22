import { AutoMovieArchetypeLaceUpShoe } from "../../models/props/equipment/AutoMovieArchetypeLaceUpShoe";
import { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { WEARABLE_INPUTS } from "./internal/WEARABLE_INPUTS";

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

/**
 * A slender tool running from its butt at the origin to its working tip, held
 * over the run of its grip from the butt.
 */
function craft(
  kind: AutoMovieArchetypeCraftTool.Kind,
  ...more: IArchetypePromise[]
): IArchetypeCase {
  return {
    create: () =>
      AutoMovieArchetypeCraftTool.create({
        location: {
          file: "src/executable/cases/craftCases.ts",
          line: 30,
          column: 7,
        },
        kind,
      }),
    promises: [
      placed("tip", "z", { equals: { read: { type: "dimension", id: "length" } } }),
      placed("grip", "z", {
        equals: { read: { type: "size", site: "grip", of: "length" }, times: 0.5 },
      }),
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
  kind: AutoMovieArchetypeStageFootwear.Kind,
): IArchetypeCase {
  return {
    create: () =>
      AutoMovieArchetypeStageFootwear.create({
        location: {
          file: "src/executable/cases/craftCases.ts",
          line: 61,
          column: 7,
        },
        kind,
        ...WEARABLE_INPUTS.stageFootwear,
      }),
    promises: [
      {
        name: "the heel seat is the clear length behind the opening's toe end, 15 mm ahead of the heel wall as the facade states",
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
        name: "the heel holds pinch the walls on the heel seat's line",
        read: {
          type: "distance",
          from: { site: "wear" },
          to: { site: "heelLeft" },
          along: "z",
        },
        equals: 0,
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
  "craft-paintbrush": craft("paintbrush"),
  "craft-baton": craft("baton"),
  "craft-needle": craft("needle"),
  "craft-loop-tool": craft("loopTool"),
  "craft-knitting-needle": craft(
    "knittingNeedle",
    // The facade states the stitch flat 2 cm behind the tip.
    placed("stitch", "z", {
      equals: { read: { type: "dimension", id: "length" }, plus: -0.02 },
    }),
    placed("stitch", "y", {
      equals: { read: { type: "dimension", id: "radius" } },
    }),
  ),
  "craft-lace-up-shoe": {
    create: () =>
      AutoMovieArchetypeLaceUpShoe.create({
        location: {
          file: "src/executable/cases/craftCases.ts",
          line: 123,
          column: 7,
        },
        ...WEARABLE_INPUTS.laceUpShoe,
      }),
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
  "craft-stage-shoe": footwear("shoe"),
  "craft-stage-sock": footwear("sock"),
};
