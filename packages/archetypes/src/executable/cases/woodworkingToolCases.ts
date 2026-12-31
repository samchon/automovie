import type { IAutoMoviePart } from "@automovie/interface";

import { AutoMovieArchetypeWoodworkingTool } from "../../templates/props/tool/AutoMovieArchetypeWoodworkingTool";
import type { IArchetypeCase } from "./IArchetypeCase";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { faultyCases } from "./internal/faultyCases";
import { liesOn } from "./internal/liesOn";
import { padPromises } from "./internal/padPromises";
import { spanPromise } from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";

const { sandingBlock, measuringTape, chisel } =
  AutoMovieArchetypeWoodworkingTool.REFERENCE;
const CASE: readonly string[] = [
  "caseLeft",
  "caseRight",
  "caseFront",
  "caseBack",
];
const LEAVES: readonly string[] = Array.from(
  { length: measuringTape.leaves },
  (_, i) => `leaf${i}`,
);

type Changes = Partial<
  Record<AutoMovieArchetypeWoodworkingTool.Dimension, number>
>;

const block = (changes: Changes = {}): IAutoMoviePart =>
  AutoMovieArchetypeWoodworkingTool.part({
    kind: "sandingBlock",
    ...sandingBlock,
    ...changes,
    kg: changes.mass ?? sandingBlock.mass,
  });

const tape = (changes: Changes = {}): IAutoMoviePart =>
  AutoMovieArchetypeWoodworkingTool.part({
    kind: "measuringTape",
    ...measuringTape,
    ...changes,
    kg: changes.mass ?? measuringTape.mass,
  });

const cutter = (changes: Changes = {}): IAutoMoviePart =>
  AutoMovieArchetypeWoodworkingTool.part({
    kind: "chisel",
    ...chisel,
    ...changes,
    kg: changes.mass ?? chisel.mass,
  });

/** What a woodworker needs of the sanding block, measuring tape and chisel. */
export const woodworkingToolCases: Readonly<Record<string, IArchetypeCase>> = {
  "woodworking-tools-sanding-block-rest": {
    create: () => block(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "blockWidth", ["block"]),
      spanPromise("z", "blockLength", ["sheet"]),
      facingPromise("gritFace", "y", 180),
      facingPromise("grip", "y", 0),
      {
        name: "the hand holds the wood above the abrasive sheet",
        read: {
          type: "distance",
          from: { site: "gritFace" },
          to: { site: "grip" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "blockHeight" },
          plus: { read: { type: "dimension", id: "sheetThickness" } },
        },
      },
      {
        name: "the sheet clasps the block",
        read: { type: "gap", from: ["sheet"], to: ["block"] },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  ...faultyCases(block, {
    "woodworking-tools-sanding-block-foreign-dimension": [{ travel: measuringTape.travel }, OTHER_KIND_REASON],
    "woodworking-tools-sanding-block-pointed": [
      { topInset: 0.5 * sandingBlock.blockWidth }, "The top keeps a width between its cut corners.",
    ],
    "woodworking-tools-sanding-block-high-sheet": [
      { sheetRise: sandingBlock.blockHeight + 0.001 }, "The block rises from the sheet's ends to its top.",
    ],
    "woodworking-tools-sanding-block-short": [
      { blockLength: 0.01 }, "The block between the sheet's ends outruns its cut corners.",
    ],
  }),
  "woodworking-tools-measuring-tape-rest": {
    create: () => tape(),
    promises: [
      RESTING_PROMISE,
      spanPromise("z", "caseLength", CASE),
      spanPromise("x", "caseWidth", CASE),
      spanPromise("y", "caseHeight", CASE),
      {
        name: "the hook of the wound blade rests on the mouth",
        read: {
          type: "distance",
          from: { parts: CASE, align: { z: "max" } },
          to: { site: "hookTip" },
          along: "z",
        },
        equals: 0,
      },
      facingPromise("hookTip", "z", 180),
      facingPromise("caseGrip", "x", 0),
      {
        name: "the hook catches below the blade",
        read: {
          type: "distance",
          from: { site: "hookTip" },
          to: { parts: LEAVES, align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "hookDrop" } },
      },
      {
        name: "the wound blade lies clear of its case",
        read: { type: "gap", from: LEAVES, to: CASE },
        least: 1e-4,
      },
    ],
  },
  "woodworking-tools-measuring-tape-extended": {
    create: () => tape(),
    state: { bladeExtension: measuringTape.travel },
    promises: [
      travelPromise("bladeExtension"),
      {
        name: "the hook advances by the draw",
        read: {
          type: "distance",
          from: { parts: CASE, align: { z: "max" } },
          to: { site: "hookTip" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "travel" } },
      },
      {
        name: "the first leaf still starts inside the case",
        read: {
          type: "distance",
          from: { parts: ["leaf0"], align: { z: "min" } },
          to: { parts: CASE, align: { z: "max" } },
          along: "z",
        },
        least: 0.005,
      },
      {
        name: "the leaves run on as one blade",
        read: { type: "gap", from: ["leaf0"], to: ["leaf1"] },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "woodworking-tools-measuring-tape-half-drawn": {
    create: () => tape(),
    state: { bladeExtension: 0.5 * measuringTape.travel },
    promises: [
      {
        name: "the first leaf moves by its own share of the draw",
        read: { type: "travel", joint: "leaf0" },
        equals: (0.5 * measuringTape.travel) / measuringTape.leaves,
      },
    ],
  },
  "woodworking-tools-measuring-tape-locked": {
    create: () => tape(),
    state: { bladeLock: measuringTape.lockTravel },
    promises: [
      travelPromise("bladeLock"),
      ...padPromises("bladeLockPush", "lockButton", "y", "max"),
      {
        name: "the pressed lock button sinks by its travel",
        read: {
          type: "distance",
          from: { parts: CASE, align: { y: "max" } },
          to: { parts: ["lockButton"], align: { y: "max" } },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "buttonRise" },
          plus: { read: { type: "dimension", id: "lockTravel" }, times: -1 },
        },
      },
      {
        name: "the pressed button stays clear of the wound blade",
        read: { type: "gap", from: ["lockButton"], to: LEAVES },
        least: 0.005,
      },
    ],
  },
  ...faultyCases(tape, {
    "woodworking-tools-measuring-tape-foreign-dimension": [{ blockHeight: sandingBlock.blockHeight }, OTHER_KIND_REASON],
    "woodworking-tools-measuring-tape-overdrawn": [{ travel: 0.7 }, "The drawn blade's leaves still overlap."],
    "woodworking-tools-measuring-tape-long-leaf": [{ leafLength: measuringTape.caseLength }, " into caseBack"],
    "woodworking-tools-measuring-tape-lock-behind": [
      { lockPlace: 0.02 }, "The lock button starts on the flat of the case's top.",
    ],
    "woodworking-tools-measuring-tape-deep-press": [
      { lockTravel: 0.008 }, "The pressed lock button does not sink below the case top.",
    ],
    "woodworking-tools-measuring-tape-wide-blade": [{ bladeWidth: 0.034 }, " into caseLeft"],
    "woodworking-tools-measuring-tape-long-lock": [
      { lockLength: 0.04 }, "The lock button ends before the case's front corner.",
    ],
    "woodworking-tools-measuring-tape-low-mouth": [
      { hookDrop: 0.005 }, "The mouth opens above the case's lower corner.",
    ],
    "woodworking-tools-measuring-tape-high-mouth": [
      { hookDrop: 0.06 }, "The mouth opens below the case's upper corner.",
    ],
  }),
  "woodworking-tools-chisel-rest": {
    create: () => cutter(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "handleDiameter", ["handle"]),
      spanPromise("x", "neckDiameter", ["neck"]),
      spanPromise("x", "bladeWidth", ["blade"]),
      liesOn("neck", "handle"),
      liesOn("shoulder", "neck"),
      liesOn("blade", "shoulder"),
      {
        name: "the chisel runs from the strike butt to the blade edge",
        read: {
          type: "distance",
          from: { site: "strikeButt" },
          to: { site: "bladeEdge" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "handleLength" },
          plus: {
            read: { type: "dimension", id: "neckLength" },
            plus: { read: { type: "dimension", id: "bladeLength" } },
          },
        },
      },
      {
        name: "the butt and the edge lie on one axis",
        read: {
          type: "distance",
          from: { site: "strikeButt" },
          to: { site: "bladeEdge" },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      facingPromise("bladeEdge", "y", 0),
      facingPromise("strikeButt", "y", 180),
      facingPromise("grip", "z", 180),
    ],
  },
  ...faultyCases(cutter, {
    "woodworking-tools-chisel-foreign-dimension": [{ caseWall: measuringTape.caseWall }, OTHER_KIND_REASON],
    "woodworking-tools-chisel-narrow-ferrule": [
      { ferruleDiameter: 0.02 }, "The ferrule bore wraps the handle's diameter.",
    ],
    "woodworking-tools-chisel-long-ferrule": [
      { ferruleLength: 0.2 }, "The ferrule lies round the handle's front end.",
    ],
    "woodworking-tools-chisel-long-bevel": [{ bevelLength: 0.2 }, "The bevel lies within the blade's length."],
    "woodworking-tools-chisel-long-shoulder": [
      { shoulderLength: chisel.neckLength + 0.001 }, "The shoulder lies within the neck's length.",
    ],
    "woodworking-tools-chisel-wide-neck": [
      { neckDiameter: chisel.handleDiameter + 0.001 }, " over the edge of a face of handle",
    ],
  }),
  "woodworking-tools-chisel-thick-blade": {
    create: () => cutter({ bladeThickness: chisel.neckDiameter + 0.001 }),
    promises: [RESTING_PROMISE],
  },
  "woodworking-tools-chisel-wide-butt": {
    create: () => cutter({ buttDiameter: chisel.handleDiameter + 0.001 }),
    promises: [RESTING_PROMISE],
  },
  "woodworking-tools-chisel-wide-waist": {
    create: () => cutter({ waistDiameter: chisel.handleDiameter + 0.001 }),
    promises: [RESTING_PROMISE],
  },
  "woodworking-tools-chisel-narrow-blade": {
    create: () => cutter({ bladeWidth: chisel.bladeThickness - 0.001 }),
    promises: [RESTING_PROMISE],
  },
};
