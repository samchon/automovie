import { AutoMovieArchetypeLaceUpShoe } from "../../models/props/equipment/AutoMovieArchetypeLaceUpShoe";
import { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { WEARABLE_INPUTS } from "./internal/WEARABLE_INPUTS";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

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

/** A thick shoe with a long rounded toe and a high pull. */
const thickShoe = (
  changes: Partial<AutoMovieArchetypeStageFootwear.IParams> = {},
) =>
  AutoMovieArchetypeStageFootwear.create({
    location: { file: "src/executable/cases/craftCases.ts", line: 108, column: 3 },
    kind: "shoe",
    length: 0.3,
    width: 0.12,
    height: 0.09,
    mass: 0.6,
    wall: 0.015,
    soleThickness: 0.03,
    toeDepth: 0.07,
    heelSeat: 0.02,
    pullRise: 0.1,
    pullBack: 0.02,
    pullSpan: 0.08,
    pullDiameter: 0.02,
    stayDiameter: 0.01,
    ...changes,
  });

/** A narrow boot-high shoe with five rows of eyelets, of an author's sizes. */
const tallShoe = (
  changes: Partial<AutoMovieArchetypeLaceUpShoe.IParams> = {},
) =>
  AutoMovieArchetypeLaceUpShoe.create({
    location: { file: "src/executable/cases/craftCases.ts", line: 140, column: 3 },
    length: 0.31,
    width: 0.105,
    mass: 0.55,
    soleThickness: 0.025,
    wall: 0.003,
    collarHeight: 0.095,
    instepHeight: 0.08,
    toeHeight: 0.05,
    heelWidth: 0.08,
    eyeletPitch: 0.014,
    rows: 5,
    ...changes,
  });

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
  "craft-stage-shoe-of-an-author": {
    create: () => thickShoe(),
    promises: [
      MASS_PROMISE,
      partReaches("sole", "y", "min", 0),
      partReaches("sole", "y", "max", 0.03),
      partReaches("sole", "z", "max", 0.165),
      partReaches("toe", "z", "max", 0.165),
      partReaches("toe", "z", "min", 0.08),
      partReaches("left-upper", "z", "max", 0.08),
      partReaches("left-upper", "x", "min", 0.06),
      partReaches("pull", "y", "center", 0.22),
      partReaches("pull", "z", "center", -0.185),
      ...placedAt("wear", { x: 0, y: 0.03, z: -0.13 }),
      ...placedAt("opening", { y: 0.12, z: 0.15 }),
    ],
  },
  ...faultyCases(thickShoe, {
    "craft-stage-shoe-with-a-pull-wider-than-its-heel": [
      { pullSpan: 0.14 },
      "The pull stands within the heel's width.",
    ],
    "craft-stage-shoe-with-a-pull-on-its-heel": [
      { pullBack: 0.005 },
      "The pull stands clear behind the heel.",
    ],
  }),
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
      {
        name: "the toes have room under the upper up to the toe cap",
        read: {
          type: "crossings",
          from: { site: "wear", offset: { y: 0.008 } },
          to: { site: "wear", offset: { y: 0.008, z: 0.23 } },
        },
        equals: 0,
      },
    ],
  },
  "craft-lace-up-shoe-of-an-author": {
    create: () => tallShoe(),
    promises: [
      MASS_PROMISE,
      partReaches("sole", "y", "min", 0),
      partReaches("sole", "y", "max", 0.025),
      partReaches("toe-sole", "z", "max", 0.155),
      partReaches("sole", "z", "max", 0.062),
      partReaches("sole", "z", "min", -0.155),
      partReaches("heel-counter", "x", "max", 0.04),
      partReaches("heel-counter", "y", "max", 0.095),
      partReaches("toe-upper", "y", "max", 0.08),
      partReaches("toe-upper", "x", "max", 0.0525),
      partReaches("left-eyelet-5", "y", "center", 0.105),
      ...placedAt("wear", { x: 0, y: 0.025, z: -0.132 }),
      {
        name: "five eyelets stand their pitch apart",
        read: {
          type: "distance",
          from: { parts: ["left-eyelet-1"] },
          to: { parts: ["left-eyelet-5"] },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "eyeletPitch" }, times: 4 },
        within: 1e-9,
      },
    ],
  },
  "craft-lace-up-shoe-toe-bent": {
    create: () => tallShoe({ toeBend: 40 }),
    state: travelEndState("toes"),
    promises: [
      travelPromise("toes"),
      partReaches("sole", "y", "min", 0),
      partReaches("sole", "z", "max", 0.062),
    ],
  },
  ...faultyCases(tallShoe, {
    "craft-lace-up-shoe-without-room-for-toes": [
      { toeHeight: 0.026 },
      "The toes fit under the upper.",
    ],
    "craft-lace-up-shoe-with-eyelets-over-its-toes": [
      { eyeletPitch: 0.03 },
      "The eyelets end behind the ball.",
    ],
    "craft-lace-up-shoe-with-a-tongue-through-its-eyelets": [
      { tongueWidth: 0.05, tongueThickness: 0.03 },
      "tongue",
    ],
  }),
  "craft-stage-shoe": footwear("shoe"),
  "craft-stage-sock": footwear("sock"),
};
