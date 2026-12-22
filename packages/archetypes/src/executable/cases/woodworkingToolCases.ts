import { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const REF = AutoMovieArchetypeWoodworkingTool.REFERENCE;
const FILE = "src/executable/cases/woodworkingToolCases.ts";

/** What a woodworker needs of the sanding block, measuring tape and chisel. */
export const woodworkingToolCases: Readonly<Record<string, IArchetypeCase>> = {
  "woodworking-tools-sanding-block-rest": {
    create: () => AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 12, column: 19 }, kind: "sandingBlock", ...REF.sandingBlock }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "blockWidth", ["block"]),
      spanPromise("z", "blockLength", ["sheet"]),
      {
        name: "the grit face points down",
        read: { type: "angle", from: { site: "gritFace", axis: "y" }, to: "y" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the grip faces up",
        read: { type: "angle", from: { site: "grip", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "woodworking-tools-sanding-block-flat": {
    create: () => AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 32, column: 19 }, kind: "sandingBlock", ...REF.sandingBlock, blockHeight: 0 }),
    refused: true,
  },
  "woodworking-tools-sanding-block-short": {
    create: () => AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 36, column: 19 }, kind: "sandingBlock", ...REF.sandingBlock, blockLength: 0.01 }),
    refused: true,
  },
  "woodworking-tools-measuring-tape-rest": {
    create: () => AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 40, column: 19 }, kind: "measuringTape", ...REF.measuringTape }),
    promises: [
      RESTING_PROMISE,
      spanPromise("z", "caseLength", ["case"]),
      spanPromise("x", "caseWidth", ["case"]),
      {
        name: "the drawn blade extends from the case mouth to the hook",
        read: {
          type: "distance",
          from: { parts: ["case"], align: { z: "max" } },
          to: { site: "hookTip" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "extension" } },
      },
      {
        name: "the hook tip faces back toward the case",
        read: { type: "angle", from: { site: "hookTip", axis: "y" }, to: "z" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the palm side of the case grip faces out to the left",
        read: { type: "angle", from: { site: "caseGrip", axis: "y" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "woodworking-tools-measuring-tape-extended": {
    create: () => AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 70, column: 19 }, kind: "measuringTape", ...REF.measuringTape }),
    state: { bladeExtension: REF.measuringTape.travel },
    promises: [
      {
        name: "the hook advances by the slider travel",
        read: {
          type: "distance",
          from: { parts: ["case"], align: { z: "max" } },
          to: { site: "hookTip" },
          along: "z",
        },
        equals: {
          read: { type: "dimension", id: "extension" },
          plus: { read: { type: "dimension", id: "travel" } },
        },
      },
      {
        name: "the blade reaches the end of its draw travel",
        read: { type: "travel", joint: "bladeExtension" },
        equals: { read: { type: "dimension", id: "travel" } },
      },
    ],
  },
  "woodworking-tools-measuring-tape-locked": {
    create: () => AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 94, column: 19 }, kind: "measuringTape", ...REF.measuringTape }),
    state: { bladeLock: REF.measuringTape.lockTravel },
    promises: [
      {
        name: "the pressed lock button sinks by its travel",
        read: {
          type: "distance",
          from: { parts: ["case"], align: { y: "max" } },
          to: { parts: ["lockButton"], align: { y: "max" } },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "buttonRise" },
          plus: { read: { type: "dimension", id: "lockTravel" }, times: -1 },
        },
      },
      {
        name: "the lock button reaches the end of its press",
        read: { type: "travel", joint: "bladeLock" },
        equals: { read: { type: "dimension", id: "lockTravel" } },
      },
    ],
  },
  "woodworking-tools-measuring-tape-long-tail": {
    create: () => AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 118, column: 19 }, kind: "measuringTape", ...REF.measuringTape, travel: 0.09 }),
    refused: true,
  },
  "woodworking-tools-measuring-tape-deep-press": {
    create: () => AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 122, column: 19 }, kind: "measuringTape", ...REF.measuringTape, lockTravel: 0.008 }),
    refused: true,
  },
  "woodworking-tools-measuring-tape-wide-blade": {
    create: () => AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 126, column: 19 }, kind: "measuringTape", ...REF.measuringTape, bladeWidth: 0.05 }),
    refused: true,
  },
  "woodworking-tools-chisel-rest": {
    create: () => AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 130, column: 19 }, kind: "chisel", ...REF.chisel }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "handleDiameter", ["handle"]),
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
      {
        name: "the blade edge faces up the axis",
        read: { type: "angle", from: { site: "bladeEdge", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the strike butt faces down",
        read: { type: "angle", from: { site: "strikeButt", axis: "y" }, to: "y" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the palm side of the handle faces back",
        read: { type: "angle", from: { site: "handle", axis: "y" }, to: "z" },
        equals: 180,
        within: 1e-6,
      },
    ],
  },
  "woodworking-tools-chisel-narrow-ferrule": {
    create: () => AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 182, column: 19 }, kind: "chisel", ...REF.chisel, ferruleDiameter: 0.02 }),
    refused: true,
  },
  "woodworking-tools-chisel-long-ferrule": {
    create: () => AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 186, column: 19 }, kind: "chisel", ...REF.chisel, ferruleLength: 0.2 }),
    refused: true,
  },
  "woodworking-tools-chisel-long-bevel": {
    create: () => AutoMovieArchetypeWoodworkingTool.create({ location: { file: FILE, line: 190, column: 19 }, kind: "chisel", ...REF.chisel, bevelLength: 0.2 }),
    refused: true,
  },
};
