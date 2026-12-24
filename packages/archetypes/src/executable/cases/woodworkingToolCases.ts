import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { liesOn } from "./internal/liesOn";
import { padPromises } from "./internal/padPromises";
import { spanPromise } from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";

const { sandingBlock, measuringTape, chisel } =
  AutoMovieArchetypeWoodworkingTool.REFERENCE;
const FILE = "src/executable/cases/woodworkingToolCases.ts";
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

const block = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeWoodworkingTool.create({
    location: { file: FILE, line: 31, column: 3 },
    kind: "sandingBlock",
    ...sandingBlock,
    ...changes,
  });

const tape = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeWoodworkingTool.create({
    location: { file: FILE, line: 39, column: 3 },
    kind: "measuringTape",
    ...measuringTape,
    ...changes,
  });

const cutter = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeWoodworkingTool.create({
    location: { file: FILE, line: 47, column: 3 },
    kind: "chisel",
    ...chisel,
    ...changes,
  });

const refuse = (create: () => IAutoMovieModelDeclaration): IArchetypeCase => ({
  create,
  refused: true,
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
  "woodworking-tools-sanding-block-foreign-dimension": refuse(() =>
    block({ travel: measuringTape.travel }),
  ),
  "woodworking-tools-sanding-block-flat": refuse(() =>
    block({ blockHeight: 0 }),
  ),
  "woodworking-tools-sanding-block-pointed": refuse(() =>
    block({ topInset: 0.5 * sandingBlock.blockWidth }),
  ),
  "woodworking-tools-sanding-block-high-sheet": refuse(() =>
    block({ sheetRise: sandingBlock.blockHeight + 0.001 }),
  ),
  "woodworking-tools-sanding-block-short": refuse(() =>
    block({ blockLength: 0.01 }),
  ),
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
      ...padPromises("bladeLockPad", "lockButton", "y", "max"),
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
  "woodworking-tools-measuring-tape-foreign-dimension": refuse(() =>
    tape({ blockHeight: sandingBlock.blockHeight }),
  ),
  "woodworking-tools-measuring-tape-overdrawn": refuse(() =>
    tape({ travel: 0.7 }),
  ),
  "woodworking-tools-measuring-tape-long-leaf": refuse(() =>
    tape({ leafLength: measuringTape.caseLength }),
  ),
  "woodworking-tools-measuring-tape-lock-behind": refuse(() =>
    tape({ lockPlace: 0.02 }),
  ),
  "woodworking-tools-measuring-tape-deep-press": refuse(() =>
    tape({ lockTravel: 0.008 }),
  ),
  "woodworking-tools-measuring-tape-wide-blade": refuse(() =>
    tape({ bladeWidth: 0.034 }),
  ),
  "woodworking-tools-measuring-tape-long-lock": refuse(() =>
    tape({ lockLength: 0.04 }),
  ),
  "woodworking-tools-measuring-tape-low-mouth": refuse(() =>
    tape({ hookDrop: 0.005 }),
  ),
  "woodworking-tools-measuring-tape-high-mouth": refuse(() =>
    tape({ hookDrop: 0.06 }),
  ),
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
      facingPromise("handle", "z", 180),
    ],
  },
  "woodworking-tools-chisel-foreign-dimension": refuse(() =>
    cutter({ caseWall: measuringTape.caseWall }),
  ),
  "woodworking-tools-chisel-narrow-ferrule": refuse(() =>
    cutter({ ferruleDiameter: 0.02 }),
  ),
  "woodworking-tools-chisel-long-ferrule": refuse(() =>
    cutter({ ferruleLength: 0.2 }),
  ),
  "woodworking-tools-chisel-long-bevel": refuse(() =>
    cutter({ bevelLength: 0.2 }),
  ),
  "woodworking-tools-chisel-thick-blade": refuse(() =>
    cutter({ bladeThickness: chisel.neckDiameter + 0.001 }),
  ),
  "woodworking-tools-chisel-wide-neck": refuse(() =>
    cutter({ neckDiameter: chisel.handleDiameter + 0.001 }),
  ),
  "woodworking-tools-chisel-wide-butt": refuse(() =>
    cutter({ buttDiameter: chisel.handleDiameter + 0.001 }),
  ),
  "woodworking-tools-chisel-wide-waist": refuse(() =>
    cutter({ waistDiameter: chisel.handleDiameter + 0.001 }),
  ),
  "woodworking-tools-chisel-long-shoulder": refuse(() =>
    cutter({ shoulderLength: chisel.neckLength + 0.001 }),
  ),
  "woodworking-tools-chisel-narrow-blade": refuse(() =>
    cutter({ bladeWidth: chisel.bladeThickness - 0.001 }),
  ),
};
