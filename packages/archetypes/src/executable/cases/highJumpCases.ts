import { HIGH_JUMP_APPARATUS } from "../../internal/track-apparatus/HIGH_JUMP_APPARATUS";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeHighJump } from "../../templates/sport/equipment/AutoMovieArchetypeHighJump";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { partReaches } from "./internal/partReaches";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";
import { asPartCase } from "./internal/asPartCase";

/** The bar with both its end pieces. */
const BAR = ["crossbar/rod", "crossbar/leftEnd", "crossbar/rightEnd"] as const;

/** Each end piece lies on what holds it. */
const held = (by: string): IArchetypePromise[] =>
  (["left", "right"] as const).map((hand) => ({
    name: `the ${hand} end of the bar lies on its ${by}`,
    read: { type: "gap", from: [`crossbar/${hand}End`], to: [`${hand}${by}`] },
    equals: 0,
    within: 1e-6,
  }));

/** A school's low high jump, every size its author's. */
const schoolJump = (
  changes: Partial<AutoMovieArchetypeHighJump.IPartParams> = {},
) =>
  asPartCase("case", AutoMovieArchetypeHighJump.part({
    height: 1.1,
    length: 3,
    diameter: 0.025,
    endLength: 0.12,
    endWidth: 0.028,
    span: 3.06,
    above: 0.4,
    uprightDiameter: 0.04,
    supportLength: 0.05,
    supportWidth: 0.03,
    supportThickness: 0.004,
    baseLength: 0.6,
    baseWidth: 0.3,
    baseHeight: 0.01,
    massKg: 14,
    barKg: 1.5,
    dislodge: 0.5,
    ...changes,
  }), { seed: 1 });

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
      asPartCase("case", AutoMovieArchetypeHighJump.part({
        kind: "highJump",
        massKg: SPORT_INPUTS.highJump.mass,
        height: 2,
        length: 4,
        span: 4.02,
        diameter: 0.03,
      }), { seed: 3 }),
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
          to: { parts: ["crossbar/rod"], align: { y: "max" } },
          along: "y",
        },
        equals: 2,
        within: 1e-9,
      },
      {
        name: "the crossbar is 30 mm through",
        read: { type: "extent", parts: ["crossbar/rod"], along: "y" },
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
          to: { parts: ["leftBase"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      ...held("Support"),
      {
        name: "the bar's left end keeps 10 mm from its upright, as the rule's figure asks",
        read: { type: "gap", from: ["crossbar/leftEnd"], to: ["leftUpright"] },
        equals: HIGH_JUMP_APPARATUS.highJump.clear,
        within: 1e-6,
      },
      {
        name: "the uprights stand the span apart",
        read: { type: "gap", from: ["leftUpright"], to: ["rightUpright"] },
        equals: 4.02,
        within: 1e-6,
      },
      partReaches("leftUpright", "y", "max", 2.1),
      MASS_PROMISE,
    ],
  },
  "high-jump-school": {
    create: () => schoolJump(),
    promises: [
      MASS_PROMISE,
      spanPromise("x", "length", BAR),
      spanPromise("y", "diameter", ["crossbar/rod"]),
      spanPromise("x", "endLength", ["crossbar/leftEnd"]),
      spanPromise("z", "endWidth", ["crossbar/leftEnd"]),
      spanPromise("x", "supportLength", ["rightSupport"]),
      spanPromise("z", "supportWidth", ["rightSupport"]),
      spanPromise("y", "supportThickness", ["rightSupport"]),
      spanPromise("z", "baseLength", ["rightBase"]),
      partReaches("crossbar/rod", "y", "max", 1.1),
      partReaches("rightUpright", "y", "max", 1.5),
      partReaches("rightUpright", "x", "max", -1.53),
      ...held("Support"),
    ],
  },
  "high-jump-school-on-pegs": {
    create: () => schoolJump({
      holds: "pegs", supportLength: undefined, supportWidth: undefined, supportThickness: undefined,
      span: 2.9, uprightSpan: 3.3, setback: 0.2,
    }),
    promises: [
      MASS_PROMISE,
      partReaches("crossbar/rod", "z", "center", 0.2),
      partReaches("rightUpright", "x", "max", -1.65),
      ...held("Peg"),
    ],
  },
  ...faultyCases(schoolJump, {
    "high-jump-bar-between-the-uprights": [{ span: 2.95 }, "into leftUpright"],
    "high-jump-of-its-author-without-a-bar": [{ length: undefined }, "The bar reaches from one upright to the other."],
    "high-jump-bar-in-the-feet": [{ height: 0.02 }, "into leftBase"],
    "high-jump-bar-in-the-ground": [{ height: 0.02 }, "below what carries the model"],
    "high-jump-bar-all-ends": [{ endLength: 1.6 }, "into crossbar/rightEnd"],
  }),
  "pole-vault-4-m": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeHighJump.part({
        kind: "poleVault",
        massKg: SPORT_INPUTS.poleVault.mass,
        height: 4,
        length: 4.5,
        span: 4.3,
        diameter: 0.03,
        setback: 0.5,
        ...BOX,
      }), { seed: 3 }),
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
          from: { parts: ["rightPeg"], align: { x: "max" } },
          to: { parts: ["leftPeg"], align: { x: "min" } },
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
          from: { parts: ["crossbar/leftEnd"], align: { x: "max" } },
          to: { parts: ["leftUpright"], align: { x: "min" } },
          along: "x",
        },
        equals: 0.2,
        within: 1e-9,
      },
      ...held("Peg"),
      ...held("Backing"),
      MASS_PROMISE,
      {
        name: "the right standard stands clear of the bar's end",
        read: {
          type: "distance",
          from: { parts: ["rightUpright"], align: { x: "max" } },
          to: { parts: ["crossbar/rightEnd"], align: { x: "min" } },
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
            parts: ["leftBase", "rightBase"],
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
        read: { type: "extent", parts: ["boxFloor"], along: "x" },
        equals: BOX.boxWidth,
      },
      {
        name: "the stop board is 0.408 m wide at the runway",
        read: { type: "extent", parts: ["boxStop"], along: "x" },
        equals: BOX.boxTop,
      },
      {
        name: "the box is 0.15 m wide where the pole is caught",
        read: { type: "gap", from: ["leftBoxSide"], to: ["rightBoxSide"] },
        equals: BOX.boxEnd,
        within: 1e-6,
      },
      {
        name: "the box reaches 1.08 m back at runway level",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["boxFloor"], align: { z: "min" } },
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
            parts: ["boxFloor", "boxStop", "leftBoxSide", "rightBoxSide"],
            align: { y: "max" },
          },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "each side closes the box against its floor",
        read: { type: "gap", from: ["$"], to: ["boxFloor"] },
        each: "BoxSide",
        equals: 0,
        within: 1e-6,
      },
      {
        name: "each side closes the box against its stop board",
        read: { type: "gap", from: ["$"], to: ["boxStop"] },
        each: "BoxSide",
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "pole-vault-drawn-box": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeHighJump.part({
        kind: "poleVault",
        massKg: SPORT_INPUTS.poleVault.mass,
      }), { seed: 5 }),
    promises: [
      {
        name: "the drawn stop board ends at the drawn width",
        read: { type: "extent", parts: ["boxStop"], along: "x" },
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
      asPartCase("case", AutoMovieArchetypeHighJump.part({
        kind: "poleVault",
        massKg: SPORT_INPUTS.poleVault.mass,
        boxEnd: 0.375,
      }), { seed: 5 }),
    faults: true,
  },
  "high-jump-with-a-box": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeHighJump.part({
        kind: "highJump",
        massKg: SPORT_INPUTS.highJump.mass,
        boxDepth: BOX.boxDepth,
      }), { seed: 5 }),
    faults: true,
  },
};
