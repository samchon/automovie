import { AutoMovieArchetypeLaptop } from "../../models/props/instrument/AutoMovieArchetypeLaptop";
import type { IArchetypeCase } from "./IArchetypeCase";
import { KEYBOARD_INPUTS } from "./internal/KEYBOARD_INPUTS";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { liesOn } from "./internal/liesOn";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { travelEndState } from "./internal/travelEndState";

/** The palm rest strip of the laptop cases, authored in metres. */
const PALM_REST = { depth: 0.07, trackpadWidth: 0.1, trackpadDepth: 0.055 } as const;

/** The strip of the author's own laptop, metres. */
const OWN_PALM_REST = { depth: 0.08, trackpadWidth: 0.11, trackpadDepth: 0.07 } as const;

/** A thicker laptop of an author's own, with a smaller display in its lid. */
const ownLaptop = (palmRest: AutoMovieArchetypeLaptop.IPalmRest = OWN_PALM_REST) =>
  AutoMovieArchetypeLaptop.create({
    location: { file: "src/executable/cases/laptopCases.ts", line: 14, column: 3 },
    sizes: "specimen",
    width: 0.32,
    depth: 0.22,
    closedHeight: 0.018,
    mass: 1.6,
    margin: 0.01,
    opening: 120,
    lidThickness: 0.007,
    lidMass: 0.5,
    palmRest,
    build: { display: { width: 0.9, height: 0.88 } },
  });

/** The lid, palm rest, trackpad and power contacts of a laptop. */
export const laptopCases: Readonly<Record<string, IArchetypeCase>> = {
  "laptop-of-an-own-size": {
    create: () => ownLaptop(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("base", "y", "max", 0.011),
      partReaches("spaceCap", "y", "max", 0.011),
      partReaches("powerKey", "y", "max", 0.011),
      partReaches("trackpad", "x", "max", 0.055),
      ...placedAt("trackpad", { x: 0, y: 0.011, z: 0.06 }),
      {
        name: "the screen is as wide as the display",
        read: { type: "size", site: "screen", of: "width" },
        equals: 0.9 * 0.32,
        within: 1e-9,
      },
      {
        name: "the screen is as high as the display",
        read: { type: "size", site: "screen", of: "depth" },
        equals: 0.88 * 0.22,
        within: 1e-9,
      },
      {
        name: "the hinge stops at the author's opening",
        read: { type: "size", site: "hinge", of: "travel" },
        equals: 120,
      },
      liesOn("lid", "base"),
      partReaches("lid", "y", "max", 0.018),
    ],
  },
  "laptop-of-an-own-size-open": {
    create: () => ownLaptop(),
    state: travelEndState("hinge"),
    promises: [
      {
        name: "the screen leans back by what the opening leaves of a half turn",
        read: { type: "angle", from: { site: "screen", axis: "y" }, to: "y" },
        equals: 180 - 120,
        within: 1e-6,
      },
    ],
  },
  "laptop-keys-pressed": {
    create: () => ownLaptop(),
    state: travelEndState({ hinge: "travel", powerButton: "travel", spacePress: "travel" }),
    promises: [
      partReaches("powerKey", "y", "max", 0.8 * 0.011),
      partReaches("spaceCap", "y", "max", 0.8 * 0.011),
      partReaches("altLeftCap", "y", "max", 0.011),
    ],
  },
  ...faultyCases(ownLaptop, {
    "laptop-trackpad-against-the-keys": [
      { ...OWN_PALM_REST, trackpadDepth: 0.081 },
      "trackpad stands",
    ],
    "laptop-strip-through-the-rear-edge": [
      { ...OWN_PALM_REST, depth: 0.12 },
      "touch or cross",
    ],
  }),
  "laptop-sites": {
    create: () => AutoMovieArchetypeLaptop.create({ location: { file: "src/executable/cases/laptopCases.ts", line: 13, column: 19 }, ...KEYBOARD_INPUTS.laptop, model: "air13", palmRest: PALM_REST }),
    promises: [
      RESTING_PROMISE,
      {
        name: "the lid grip pinches across the lid thickness",
        read: { type: "size", site: "lidGrip", of: "aperture" },
        equals: { read: { type: "dimension", id: "lidThickness" } },
      },
      {
        name: "the lid grip rises out of the lid's top edge square to the screen",
        read: { type: "angle", from: { site: "lidGrip", axis: "y" }, to: { site: "screen", axis: "y" } },
        equals: 90,
        within: 1e-6,
      },
      {
        name: "the trackpad lies on the deck's top",
        read: { type: "distance", from: { parts: ["base"], align: { y: "max" } }, to: { site: "trackpad" }, along: "y" },
        equals: 0,
      },
      {
        name: "the trackpad is the author's width",
        read: { type: "size", site: "trackpad", of: "width" },
        equals: PALM_REST.trackpadWidth,
      },
      {
        name: "the trackpad is the author's depth",
        read: { type: "size", site: "trackpad", of: "depth" },
        equals: PALM_REST.trackpadDepth,
      },
      {
        name: "the palm rest lies on the deck's top",
        read: { type: "distance", from: { parts: ["base"], align: { y: "max" } }, to: { site: "palmRestSteady" }, along: "y" },
        equals: 0,
      },
      {
        name: "the palm rest lies between the front edge and the key field",
        read: { type: "distance", from: { site: "palmRestSteady" }, to: { parts: ["base"], align: { z: "max" } }, along: "z" },
        equals: KEYBOARD_INPUTS.laptop.margin + PALM_REST.depth / 2,
      },
      {
        name: "the palm rest lies in front of the key field",
        read: { type: "distance", from: { site: "keys" }, to: { site: "palmRestSteady" }, along: "z" },
        equals: (5 * 0.01905 + PALM_REST.depth) / 2,
      },
      {
        name: "the palm rest sits left of the trackpad",
        read: { type: "distance", from: { site: "palmRestSteady" }, to: { site: "trackpad" }, along: "x" },
        equals: {
          read: { type: "dimension", id: "width" },
          times: 0.25,
          plus: {
            read: { type: "size", site: "trackpad", of: "width" },
            times: 0.25,
            plus: { read: { type: "dimension", id: "margin" }, times: -0.5 },
          },
        },
      },
      {
        name: "the trackpad lies in front of the home row",
        read: { type: "distance", from: { site: "homeRow" }, to: { site: "trackpad" }, along: "z" },
        equals: (5 * 0.01905 + PALM_REST.depth) / 2,
      },
      {
        name: "the power button faces up out of the deck",
        read: { type: "angle", from: { site: "powerButton", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the power button travels 20 percent of the base thickness",
        read: { type: "size", site: "powerButton", of: "travel" },
        equals: { read: { type: "dimension", id: "height" }, times: 0.2 },
      },
    ],
  },
  "laptop-open": {
    create: () => AutoMovieArchetypeLaptop.create({ location: { file: "src/executable/cases/laptopCases.ts", line: 89, column: 19 }, ...KEYBOARD_INPUTS.laptop, model: "air13", palmRest: PALM_REST }),
    state: (model) => ({
      hinge: model.affordances.find(({ id }) => id === "hinge")!.travel!,
    }),
    promises: [
      {
        name: "the hinge reaches the end of its travel",
        read: { type: "travel", joint: "hinge" },
        equals: { read: { type: "size", site: "hinge", of: "travel" } },
      },
      {
        name: "the trackpad stays on the deck while the lid opens",
        read: { type: "distance", from: { parts: ["base"], align: { y: "max" } }, to: { site: "trackpad" }, along: "y" },
        equals: 0,
      },
      {
        name: "the trackpad stays in front of the home row while the lid opens",
        read: { type: "distance", from: { site: "homeRow" }, to: { site: "trackpad" }, along: "z" },
        equals: (5 * 0.01905 + PALM_REST.depth) / 2,
      },
    ],
  },
  "laptop-without-palm-rest": {
    create: () => AutoMovieArchetypeLaptop.create({ location: { file: "src/executable/cases/laptopCases.ts", line: 113, column: 19 }, ...KEYBOARD_INPUTS.laptop, model: "air13" }),
    promises: [
      {
        name: "the home row keeps its place before any palm rest",
        read: { type: "distance", from: { at: {} }, to: { site: "homeRow" }, along: "z" },
        equals: 0.215 / 2 - KEYBOARD_INPUTS.laptop.margin - (5 * 0.01905) / 2,
      },
    ],
  },
  "laptop-palm-rest-too-deep": {
    create: () => AutoMovieArchetypeLaptop.create({ location: { file: "src/executable/cases/laptopCases.ts", line: 123, column: 19 }, ...KEYBOARD_INPUTS.laptop, model: "air13", palmRest: { ...PALM_REST, depth: 0.12 } }),
    faults: true,
  },
  "laptop-trackpad-deeper-than-its-strip": {
    create: () => AutoMovieArchetypeLaptop.create({ location: { file: "src/executable/cases/laptopCases.ts", line: 128, column: 19 }, ...KEYBOARD_INPUTS.laptop, model: "air13", palmRest: { ...PALM_REST, trackpadDepth: 0.08 } }),
    faults: true,
  },
};
