import { TOOL_INPUTS } from "./internal/TOOL_INPUTS";
import { CONTAINER_INPUTS } from "./internal/CONTAINER_INPUTS";
import { AutoMovieArchetypeCookingPot } from "../../models/props/household/AutoMovieArchetypeCookingPot";
import { AutoMovieArchetypeFork } from "../../models/props/household/AutoMovieArchetypeFork";
import { AutoMovieArchetypeLadle } from "../../models/props/household/AutoMovieArchetypeLadle";
import { AutoMovieArchetypeSpoon } from "../../models/props/household/AutoMovieArchetypeSpoon";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** A cooking pot's body, without its handles. */
const POT_BODY: string[] = ["floor", "wall"];

/** The butt stands at the origin and the far end marks the whole length. */
const HANDLED_LENGTH: readonly IArchetypePromise[] = [
  {
    name: "the handle's butt stands at the origin",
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
    name: "the utensil is as long as its length",
    read: {
      type: "distance",
      from: { at: {} },
      to: { parts: null, align: { y: "max" } },
      along: "y",
    },
    equals: { read: { type: "dimension", id: "length" } },
    within: 1e-9,
  },
];

/** The handle runs up to the working end, whose face looks out along an axis. */
function working(
  end: string,
  out: "y" | "z",
): readonly IArchetypePromise[] {
  return [
    {
      name: `the handle runs up to the ${end}`,
      read: {
        type: "distance",
        from: { parts: ["handle"], align: { y: "max" } },
        to: { parts: [end], align: { y: "min" } },
        along: "y",
      },
      most: 1e-9,
    },
    {
      name: `the working face looks out along +${out.toUpperCase()}`,
      read: { type: "angle", from: { site: "face", axis: "y" }, to: out },
      equals: 0,
      within: 1e-6,
    },
  ];
}

/** The rim is at the pot's height, over a round floor and wall of its diameter. */
const POT_SPAN: readonly IArchetypePromise[] = [
  {
    name: "the pot stands on the floor",
    read: {
      type: "distance",
      from: { at: {} },
      to: { parts: POT_BODY, align: { y: "min" } },
      along: "y",
    },
    equals: 0,
    within: 1e-9,
  },
  {
    name: "the rim is as high as the height",
    read: { type: "distance", from: { at: {} }, to: { site: "rim" }, along: "y" },
    equals: { read: { type: "dimension", id: "height" } },
    within: 1e-9,
  },
  {
    name: "the vessel spans its diameter",
    read: { type: "extent", parts: POT_BODY, along: "x" },
    equals: { read: { type: "dimension", id: "diameter" } },
    within: 1e-9,
  },
  {
    name: "the vessel is as deep as it is wide",
    read: { type: "extent", parts: POT_BODY, along: "z" },
    equals: { read: { type: "dimension", id: "diameter" } },
    within: 1e-9,
  },
];

/** The facts that make each kitchen and table utensil right. */
export const tablewareCases: Readonly<Record<string, IArchetypeCase>> = {
  "tableware-spoon": {
    create: () => AutoMovieArchetypeSpoon.create({ location: { file: "src/executable/cases/tablewareCases.ts", line: 99, column: 19 },  ...TOOL_INPUTS.spoon }, 1),
    promises: [
      ...HANDLED_LENGTH,
      {
        name: "the selected spoon is 15 cm long",
        read: { type: "extent", along: "y" },
        equals: 0.15,
        within: 1e-9,
      },
      ...working("bowl", "z"),
    ],
  },
  "tableware-spoon-all-bowl-refused": {
    create: () => AutoMovieArchetypeSpoon.create({ location: { file: "src/executable/cases/tablewareCases.ts", line: 112, column: 19 },  ...TOOL_INPUTS.spoon, bowl: 0.15 }, 1),
    refused: "Value outside The bowl ends a longer spoon.",
  },
  "tableware-fork": {
    create: () => AutoMovieArchetypeFork.create({ location: { file: "src/executable/cases/tablewareCases.ts", line: 116, column: 19 },  ...TOOL_INPUTS.fork }, 1),
    promises: [
      ...HANDLED_LENGTH,
      {
        name: "the fork's contact is at its tines' tip",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      ...working("tines", "y"),
    ],
  },
  "tableware-fork-negative-grip-refused": {
    create: () => AutoMovieArchetypeFork.create({ location: { file: "src/executable/cases/tablewareCases.ts", line: 134, column: 19 },  ...TOOL_INPUTS.fork, gripDiameter: -0.01 }, 1),
    refused: "Value outside Measure the selected tool in metres.",
  },
  "tableware-carving-fork": {
    // Two long tines on an author's own plate.
    create: () =>
      AutoMovieArchetypeFork.create({
        location: { file: "src/executable/cases/tablewareCases.ts", line: 142, column: 7 },
        length: 0.28,
        blade: 0.1,
        bladeWidth: 0.022,
        gripDiameter: 0.014,
        mass: 0.12,
        tines: 2,
        tineLength: 0.09,
        sheet: 0.003,
      }),
    promises: [
      ...HANDLED_LENGTH,
      {
        name: "the plate is as wide as stated",
        read: { type: "extent", parts: ["tines"], along: "x" },
        equals: 0.022,
        within: 1e-9,
      },
      ...working("tines", "y"),
    ],
  },
  "tableware-fork-tines-as-long-as-the-plate-refused": {
    create: () =>
      AutoMovieArchetypeFork.create({
        location: { file: "src/executable/cases/tablewareCases.ts", line: 167, column: 7 },
        ...TOOL_INPUTS.fork,
        tineLength: TOOL_INPUTS.fork.blade,
      }),
    refused: "Value outside",
  },
  "tableware-table-spoon": {
    // A longer spoon with an oval bowl of an author's sizes.
    create: () =>
      AutoMovieArchetypeSpoon.create({
        location: { file: "src/executable/cases/tablewareCases.ts", line: 177, column: 7 },
        length: 0.2,
        bowl: 0.065,
        bowlWidth: 0.044,
        bowlDepth: 0.011,
        sheet: 0.0012,
        gripLength: 0.09,
        gripDiameter: 0.0095,
        mass: 0.06,
      }),
    promises: [
      ...HANDLED_LENGTH,
      {
        name: "the bowl is narrower than it is long",
        read: { type: "extent", parts: ["bowl"], along: "x" },
        equals: 0.044,
        within: 1e-9,
      },
      {
        name: "the bowl is as deep as stated",
        read: { type: "extent", parts: ["bowl"], along: "z" },
        equals: 0.011,
        within: 1e-9,
      },
      ...working("bowl", "z"),
    ],
  },
  "tableware-gravy-ladle": {
    // A small ladle of an author's sizes with an oval bowl.
    create: () =>
      AutoMovieArchetypeLadle.create({
        location: { file: "src/executable/cases/tablewareCases.ts", line: 209, column: 7 },
        gripDiameter: TOOL_INPUTS.ladle.gripDiameter,
        length: 0.26,
        bowl: 0.07,
        bowlWidth: 0.08,
        bowlDepth: 0.025,
        sheet: 0.0015,
        hook: 0.02,
        mass: 0.15,
      }),
    promises: [
      ...HANDLED_LENGTH,
      {
        name: "the bowl is wider than it is long",
        read: { type: "extent", parts: ["bowl"], along: "x" },
        equals: 0.08,
        within: 1e-9,
      },
      ...working("bowl", "z"),
    ],
  },
  "tableware-ladle-hook-as-long-as-its-handle-refused": {
    create: () =>
      AutoMovieArchetypeLadle.create({
        location: { file: "src/executable/cases/tablewareCases.ts", line: 234, column: 7 },
        ...TOOL_INPUTS.ladle,
        hook: 0.24,
      }),
    refused: "leave a handle",
  },
  "tableware-ladle": {
    create: () => AutoMovieArchetypeLadle.create({ location: { file: "src/executable/cases/tablewareCases.ts", line: 138, column: 19 },  ...TOOL_INPUTS.ladle }, 1),
    promises: [
      ...HANDLED_LENGTH,
      {
        name: "the bowl is as wide as its diameter",
        read: { type: "extent", parts: ["bowl"], along: "x" },
        equals: { read: { type: "dimension", id: "bowl" } },
        within: 1e-9,
      },
      ...working("bowl", "z"),
    ],
  },
  "tableware-saucepan": {
    create: () =>
      AutoMovieArchetypeCookingPot.create({
        location: {
          file: "src/executable/cases/tablewareCases.ts",
          line: 151,
          column: 7,
        },
        ...CONTAINER_INPUTS.vessel.saucepan,
      }),
    promises: [
      ...POT_SPAN,
      {
        name: "the single grip runs 18 cm out from the wall",
        read: {
          type: "distance",
          from: { parts: ["wall"], align: { x: "max" } },
          to: { parts: ["handle"], align: { x: "max" } },
          along: "x",
        },
        equals: 0.18,
        within: 1e-9,
      },
    ],
  },
  "tableware-stockpot": {
    create: () =>
      AutoMovieArchetypeCookingPot.create({
        location: {
          file: "src/executable/cases/tablewareCases.ts",
          line: 163,
          column: 7,
        },
        ...CONTAINER_INPUTS.vessel.stockpot,
      }),
    promises: [
      ...POT_SPAN,
      {
        name: "the two grips mirror each other across the pot",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "leftHandle" },
          along: "x",
        },
        equals: {
          read: {
            type: "distance",
            from: { at: {} },
            to: { site: "rightHandle" },
            along: "x",
          },
          times: -1,
        },
        within: 1e-9,
      },
    ],
  },
  "tableware-pot-negative-diameter-refused": {
    create: () =>
      AutoMovieArchetypeCookingPot.create({
        location: {
          file: "src/executable/cases/tablewareCases.ts",
          line: 189,
          column: 7,
        },
        ...CONTAINER_INPUTS.vessel.stockpot,
        diameter: -1,
      }),
    refused: "Value outside IKEA 365+ pot 5 qt, 9 in across",
  },
};
