import { VESSEL_BUILDS } from "../../internal/container-geometry/VESSEL_BUILDS";
import { TOOL_INPUTS } from "./internal/TOOL_INPUTS";
import { CONTAINER_INPUTS } from "./internal/CONTAINER_INPUTS";
import { AutoMovieArchetypeCookingPot } from "../../templates/props/AutoMovieArchetypeCookingPot";
import { AutoMovieArchetypeFork } from "../../templates/props/AutoMovieArchetypeFork";
import { AutoMovieArchetypeLadle } from "../../templates/props/AutoMovieArchetypeLadle";
import { AutoMovieArchetypeSpoon } from "../../templates/props/AutoMovieArchetypeSpoon";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { asPartCase } from "./internal/asPartCase";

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
    read: { type: "distance", from: { at: {} }, to: { site: "edge" }, along: "y" },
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
    create: () => asPartCase("case", AutoMovieArchetypeSpoon.part({ ...TOOL_INPUTS.spoon, kg: TOOL_INPUTS.spoon.mass }), { seed: 1 }),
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
  "tableware-spoon-all-bowl-faulty": {
    create: () => asPartCase("case", AutoMovieArchetypeSpoon.part({ ...TOOL_INPUTS.spoon, kg: TOOL_INPUTS.spoon.mass, bowl: 0.15 }), { seed: 1 }),
    faults: "Value outside The bowl ends a longer spoon.",
  },
  "tableware-fork": {
    create: () => asPartCase("case", AutoMovieArchetypeFork.part({ ...TOOL_INPUTS.fork }), { seed: 1 }),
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
  "tableware-fork-negative-grip-faulty": {
    create: () => asPartCase("case", AutoMovieArchetypeFork.part({ ...TOOL_INPUTS.fork, gripDiameter: -0.01 }), { seed: 1 }),
    faults: "Value outside Measure the selected tool in metres.",
  },
  "tableware-carving-fork": {
    // Two long tines on an author's own plate.
    create: () =>
      AutoMovieArchetypeFork.part({
        length: 0.28,
        blade: 0.1,
        bladeWidth: 0.022,
        gripDiameter: 0.014,
        kg: 0.12,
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
  "tableware-fork-tines-as-long-as-the-plate-faulty": {
    create: () =>
      AutoMovieArchetypeFork.part({
        ...TOOL_INPUTS.fork,
        tineLength: TOOL_INPUTS.fork.blade,
      }),
    faults: "Value outside",
  },
  "tableware-table-spoon": {
    // A longer spoon with an oval bowl of an author's sizes.
    create: () =>
      AutoMovieArchetypeSpoon.part({
        length: 0.2,
        bowl: 0.065,
        bowlWidth: 0.044,
        bowlDepth: 0.011,
        sheet: 0.0012,
        gripLength: 0.09,
        gripDiameter: 0.0095,
        kg: 0.06,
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
      AutoMovieArchetypeLadle.part({
        gripDiameter: TOOL_INPUTS.ladle.gripDiameter,
        length: 0.26,
        bowl: 0.07,
        bowlWidth: 0.08,
        bowlDepth: 0.025,
        sheet: 0.0015,
        hook: 0.02,
        kg: 0.15,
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
  "tableware-ladle-hook-as-long-as-its-handle-faulty": {
    create: () =>
      AutoMovieArchetypeLadle.part({
        ...TOOL_INPUTS.ladle,
        hook: 0.24,
      }),
    faults: "leave a handle",
  },
  "tableware-ladle": {
    create: () => asPartCase("case", AutoMovieArchetypeLadle.part({ ...TOOL_INPUTS.ladle }), { seed: 1 }),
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
      AutoMovieArchetypeCookingPot.part({
        ...CONTAINER_INPUTS.vessel.saucepan, kg: CONTAINER_INPUTS.vessel.saucepan.mass,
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
        equals: VESSEL_BUILDS.saucepan.handle,
        within: 1e-9,
      },
    ],
  },
  "tableware-stockpot": {
    create: () =>
      AutoMovieArchetypeCookingPot.part({
        ...CONTAINER_INPUTS.vessel.stockpot, kg: CONTAINER_INPUTS.vessel.stockpot.mass,
      }),
    promises: [
      ...POT_SPAN,
      {
        name: "the two grips mirror each other across the pot",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "leftGrip" },
          along: "x",
        },
        equals: {
          read: {
            type: "distance",
            from: { at: {} },
            to: { site: "rightGrip" },
            along: "x",
          },
          times: -1,
        },
        within: 1e-9,
      },
    ],
  },
  "tableware-pot-negative-diameter-faulty": {
    create: () =>
      AutoMovieArchetypeCookingPot.part({
        ...CONTAINER_INPUTS.vessel.stockpot, kg: CONTAINER_INPUTS.vessel.stockpot.mass,
        diameter: -1,
      }),
    faults: "Value outside IKEA 365+ pot 5 qt, 9 in across",
  },
};
