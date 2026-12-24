import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { partReaches } from "./internal/partReaches";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";

/** The bar with both its end pieces. */
const BAR = ["crossbar", "barEnd-left", "barEnd-right"] as const;

/** Each end piece lies on what holds it. */
const held = (by: string): IArchetypePromise[] =>
  (["left", "right"] as const).map((hand) => ({
    name: `the ${hand} end of the bar lies on its ${by}`,
    read: { type: "gap", from: [`barEnd-${hand}`], to: [`${by}-${hand}`] },
    equals: 0,
    within: 1e-6,
  }));

/** A school's low high jump, every size its author's. */
const schoolJump = (
  changes: Partial<AutoMovieArchetypeHighJump.IParams> = {},
) =>
  AutoMovieArchetypeHighJump.create({
    location: { file: "src/executable/cases/highJumpCases.ts", line: 28, column: 3 },
    height: 1.1,
    length: 3,
    diameter: 0.025,
    endLength: 0.12,
    endWidth: 0.028,
    span: 3.06,
    above: 0.4,
    uprightDiameter: 0.04,
    uprightDensity: 2,
    barDensity: 0.4,
    supportLength: 0.05,
    supportWidth: 0.03,
    supportThickness: 0.004,
    baseLength: 0.6,
    baseWidth: 0.3,
    baseHeight: 0.01,
    mass: 14,
    dislodge: 0.5,
    ...changes,
  });

/** The box as World Athletics' figure states it, without its tolerance. */
const BOX = {
  boxLength: 1.08,
  boxFloor: 1,
  boxDepth: 0.2,
  boxWidth: 0.6,
  boxEnd: 0.15,
  boxTop: 0.408,
} as const;

/** The high jump and the pole vault: standards, the bar across them, the box. */
export const highJumpCases: Readonly<Record<string, IArchetypeCase>> = {
  "high-jump-2-m": {
    create: () =>
      AutoMovieArchetypeHighJump.create({ location: { file: "src/executable/cases/highJumpCases.ts", line: 9, column: 7 },  kind: "highJump", ...SPORT_INPUTS.highJump, height: 2, length: 4, span: 4.02, diameter: 0.03 },
        3,
      ),
    promises: [
      {
        name: "the crossbar is 4 m long",
        read: { type: "extent", parts: BAR, along: "x" },
        equals: 4,
        within: 1e-9,
      },
      {
        name: "the crossbar's top is the set height above the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["crossbar"], align: { y: "max" } },
          along: "y",
        },
        equals: 2,
        within: 1e-9,
      },
      {
        name: "the crossbar is 30 mm through",
        read: { type: "extent", parts: ["crossbar"], along: "y" },
        equals: 0.03,
        within: 1e-9,
      },
      {
        name: "the grip takes the bar's thickness",
        read: { type: "size", site: "bar", of: "aperture" },
        equals: 0.03,
        within: 1e-9,
      },
      {
        name: "the left standard stands on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["base-left"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      ...held("support"),
      {
        name: "the bar's left end keeps 10 mm from its upright, as the rule's figure asks",
        read: { type: "gap", from: ["barEnd-left"], to: ["upright-left"] },
        equals: 0.01,
        within: 1e-6,
      },
      {
        name: "the uprights stand the span apart",
        read: { type: "gap", from: ["upright-left"], to: ["upright-right"] },
        equals: 4.02,
        within: 1e-6,
      },
      partReaches("upright-left", "y", "max", 2.1),
      MASS_PROMISE,
    ],
  },
  "high-jump-school": {
    create: () => schoolJump(),
    promises: [
      MASS_PROMISE,
      spanPromise("x", "length", BAR),
      spanPromise("y", "diameter", ["crossbar"]),
      spanPromise("x", "endLength", ["barEnd-left"]),
      spanPromise("z", "endWidth", ["barEnd-left"]),
      spanPromise("x", "supportLength", ["support-right"]),
      spanPromise("z", "supportWidth", ["support-right"]),
      spanPromise("y", "supportThickness", ["support-right"]),
      spanPromise("z", "baseLength", ["base-right"]),
      partReaches("crossbar", "y", "max", 1.1),
      partReaches("upright-right", "y", "max", 1.5),
      partReaches("upright-right", "x", "max", -1.53),
      ...held("support"),
    ],
  },
  "high-jump-school-on-pegs": {
    create: () => schoolJump({
      holds: "pegs", supportLength: undefined, supportWidth: undefined, supportThickness: undefined,
      span: 2.9, uprightSpan: 3.3, setback: 0.2,
    }),
    promises: [
      MASS_PROMISE,
      partReaches("crossbar", "z", "center", 0.2),
      partReaches("upright-right", "x", "max", -1.65),
      ...held("peg"),
    ],
  },
  ...faultyCases(schoolJump, {
    "high-jump-bar-between-the-uprights": [{ span: 2.95 }, "into upright-"],
    "high-jump-of-its-author-without-a-bar": [{ length: undefined }, "The bar reaches from one upright to the other."],
    "high-jump-bar-in-the-feet": [{ height: 0.02 }, "into base-"],
    "high-jump-bar-in-the-ground": [{ height: 0.02 }, "below what carries the model"],
    "high-jump-bar-all-ends": [{ endLength: 1.6 }, "into barEnd-right"],
  }),
  "pole-vault-4-m": {
    create: () =>
      AutoMovieArchetypeHighJump.create({ location: { file: "src/executable/cases/highJumpCases.ts", line: 79, column: 7 },  ...SPORT_INPUTS.poleVault, kind: "poleVault",
          height: 4,
          length: 4.5,
          span: 4.3,
          diameter: 0.03,
          setback: 0.5,
          ...BOX, },
        3,
      ),
    promises: [
      {
        name: "the crossbar is 4.5 m long",
        read: { type: "extent", parts: BAR, along: "x" },
        equals: 4.5,
        within: 1e-9,
      },
      {
        name: "the pegs are the set span apart",
        read: {
          type: "distance",
          from: { parts: ["peg-right"], align: { x: "max" } },
          to: { parts: ["peg-left"], align: { x: "min" } },
          along: "x",
        },
        equals: 4.3,
        within: 1e-9,
      },
      {
        name: "the bar lies the set distance beyond the zero line",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "bar" },
          along: "z",
        },
        equals: 0.5,
        within: 1e-9,
      },
      {
        name: "the left standard stands clear of the bar's end",
        read: {
          type: "distance",
          from: { parts: ["barEnd-left"], align: { x: "max" } },
          to: { parts: ["upright-left"], align: { x: "min" } },
          along: "x",
        },
        equals: 0.2,
        within: 1e-9,
      },
      ...held("peg"),
      ...held("backing"),
      MASS_PROMISE,
      {
        name: "the right standard stands clear of the bar's end",
        read: {
          type: "distance",
          from: { parts: ["upright-right"], align: { x: "max" } },
          to: { parts: ["barEnd-right"], align: { x: "min" } },
          along: "x",
        },
        equals: 0.2,
        within: 1e-9,
      },
      {
        name: "the standards stand on the runway",
        read: {
          type: "distance",
          from: { at: {} },
          to: {
            parts: ["base-left", "base-right"],
            align: { y: "min" },
          },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the box socket is sunk 0.2 m under the runway",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "box" },
          along: "y",
        },
        equals: -0.2,
        within: 1e-9,
      },
      {
        name: "the stop board is 0.224 m from the socket to the zero line",
        read: { type: "distance", from: { at: {} }, to: { site: "box" } },
        equals: 0.224,
        within: 1e-3,
      },
      {
        name: "the box is 0.6 m wide at its front",
        read: { type: "extent", parts: ["box-floor"], along: "x" },
        equals: BOX.boxWidth,
      },
      {
        name: "the stop board is 0.408 m wide at the runway",
        read: { type: "extent", parts: ["box-stop"], along: "x" },
        equals: BOX.boxTop,
      },
      {
        name: "the box is 0.15 m wide where the pole is caught",
        read: { type: "gap", from: ["box-side-left"], to: ["box-side-right"] },
        equals: BOX.boxEnd,
        within: 1e-6,
      },
      {
        name: "the box reaches 1.08 m back at runway level",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["box-floor"], align: { z: "min" } },
          along: "z",
        },
        equals: -BOX.boxLength,
      },
      {
        name: "the box is level with the runway",
        read: {
          type: "distance",
          from: { at: {} },
          to: {
            parts: ["box-floor", "box-stop", "box-side-left", "box-side-right"],
            align: { y: "max" },
          },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "each side closes the box against its floor",
        read: { type: "gap", from: ["$"], to: ["box-floor"] },
        each: "box-side-",
        equals: 0,
        within: 1e-6,
      },
      {
        name: "each side closes the box against its stop board",
        read: { type: "gap", from: ["$"], to: ["box-stop"] },
        each: "box-side-",
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "pole-vault-drawn-box": {
    create: () =>
      AutoMovieArchetypeHighJump.create(
        {
          location: { file: "src/executable/cases/highJumpCases.ts", line: 230, column: 7 },
          ...SPORT_INPUTS.poleVault,
          kind: "poleVault",
        },
        5,
      ),
    promises: [
      {
        name: "the drawn stop board ends at the drawn width",
        read: { type: "extent", parts: ["box-stop"], along: "x" },
        equals: { read: { type: "dimension", id: "boxTop" } },
      },
      {
        name: "the drawn socket lies at the drawn depth",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "box" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "boxDepth" }, times: -1 },
      },
    ],
  },
  "pole-vault-wide-stop": {
    create: () =>
      AutoMovieArchetypeHighJump.create(
        {
          location: { file: "src/executable/cases/highJumpCases.ts", line: 258, column: 7 },
          ...SPORT_INPUTS.poleVault,
          kind: "poleVault",
          boxEnd: 0.375,
        },
        5,
      ),
    faults: true,
  },
  "high-jump-with-a-box": {
    create: () =>
      AutoMovieArchetypeHighJump.create(
        {
          location: { file: "src/executable/cases/highJumpCases.ts", line: 271, column: 7 },
          ...SPORT_INPUTS.highJump,
          kind: "highJump",
          boxDepth: BOX.boxDepth,
        },
        5,
      ),
    faults: true,
  },
};
