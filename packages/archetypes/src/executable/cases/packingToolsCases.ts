import { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const REF = AutoMovieArchetypePackingTools.REFERENCE;

/** What a packer needs of the box cutter and the packing-tape dispenser. */
export const packingToolsCases: Readonly<Record<string, IArchetypeCase>> = {
  "packing-tools-box-cutter-rest": {
    create: () => AutoMovieArchetypePackingTools.create({ location: { file: "src/executable/cases/packingToolsCases.ts", line: 11, column: 19 }, kind: "boxCutter", ...REF.boxCutter }),
    promises: [
      RESTING_PROMISE,
      spanPromise("z", "bodyLength", ["body"]),
      {
        name: "the retracted blade tip ends at the nose",
        read: { type: "distance", from: { at: {} }, to: { site: "bladeTip" }, along: "z" },
        equals: { read: { type: "dimension", id: "bodyLength" } },
      },
      {
        name: "the blade tip points forward",
        read: { type: "angle", from: { site: "bladeTip", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the released slider stops well behind the nose",
        read: {
          type: "distance",
          from: { parts: ["slider"], align: { z: "max" } },
          to: { parts: ["body"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "sliderTravel" } },
      },
    ],
  },
  "packing-tools-box-cutter-extended": {
    create: () => AutoMovieArchetypePackingTools.create({ location: { file: "src/executable/cases/packingToolsCases.ts", line: 39, column: 19 }, kind: "boxCutter", ...REF.boxCutter }),
    state: { bladeSlider: REF.boxCutter.sliderTravel },
    promises: [
      {
        name: "the blade tip advances by exactly the slider travel",
        read: { type: "distance", from: { at: {} }, to: { site: "bladeTip" }, along: "z" },
        equals: {
          read: { type: "dimension", id: "bodyLength" },
          plus: { read: { type: "dimension", id: "sliderTravel" } },
        },
      },
      {
        name: "the slider's front edge still lies on the body at full travel",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { z: "max" } },
          to: { parts: ["slider"], align: { z: "max" } },
          along: "z",
        },
        equals: 0,
      },
      {
        name: "the slider reaches the end of its travel",
        read: { type: "travel", joint: "bladeSlider" },
        equals: { read: { type: "dimension", id: "sliderTravel" } },
      },
    ],
  },
  "packing-tools-box-cutter-overwide-blade": {
    create: () => AutoMovieArchetypePackingTools.create({ location: { file: "src/executable/cases/packingToolsCases.ts", line: 68, column: 19 }, kind: "boxCutter", ...REF.boxCutter, bladeWidth: REF.boxCutter.bodyWidth * 2 }),
    refused: true,
  },
  "packing-tools-dispenser-rest": {
    create: () => AutoMovieArchetypePackingTools.create({ location: { file: "src/executable/cases/packingToolsCases.ts", line: 72, column: 19 }, kind: "packingTapeDispenser", ...REF.packingTapeDispenser }),
    promises: [
      RESTING_PROMISE,
      spanPromise("z", "length", ["base"]),
      {
        name: "the cutter edge stands at the front of the base",
        read: { type: "distance", from: { at: {} }, to: { site: "cutterEdge" }, along: "z" },
        equals: {
          read: { type: "dimension", id: "length" },
          times: 0.5,
        },
      },
      {
        name: "the roll clears the base by the declared gap",
        read: {
          type: "distance",
          from: { parts: ["base"], align: { y: "max" } },
          to: { parts: ["roll"], align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "baseGap" } },
      },
      {
        name: "the tape lead ends at the cutter",
        read: {
          type: "distance",
          from: { parts: ["tapeLead"], align: { z: "max" } },
          to: { site: "cutterEdge" },
          along: "z",
        },
        equals: 0,
      },
      {
        name: "the cutter edge faces forward",
        read: { type: "angle", from: { site: "cutterEdge", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the tape lead face points up",
        read: { type: "angle", from: { site: "tapeLead", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the handle bar faces up",
        read: { type: "angle", from: { site: "handle", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the handle bar leaves the declared fingers' room above the tape",
        read: { type: "gap", from: ["tapeLead"], to: ["handleBar"] },
        equals: { read: { type: "dimension", id: "handClearance" } },
      },
    ],
  },
  "packing-tools-dispenser-roll-turned": {
    create: () => AutoMovieArchetypePackingTools.create({ location: { file: "src/executable/cases/packingToolsCases.ts", line: 130, column: 19 }, kind: "packingTapeDispenser", ...REF.packingTapeDispenser }),
    state: { roller: 90 },
    promises: [
      {
        name: "the tape roll turns a quarter turn on its axle",
        read: { type: "travel", joint: "roller" },
        equals: 90,
      },
    ],
  },
  "packing-tools-dispenser-low-handle": {
    create: () => AutoMovieArchetypePackingTools.create({ location: { file: "src/executable/cases/packingToolsCases.ts", line: 141, column: 19 }, kind: "packingTapeDispenser", ...REF.packingTapeDispenser, handClearance: -0.001 }),
    refused: true,
  },
  "packing-tools-dispenser-wide-roll": {
    create: () => AutoMovieArchetypePackingTools.create({ location: { file: "src/executable/cases/packingToolsCases.ts", line: 145, column: 19 }, kind: "packingTapeDispenser", ...REF.packingTapeDispenser, rollWidth: REF.packingTapeDispenser.width * 0.95 }),
    refused: true,
  },
  "packing-tools-dispenser-short-base": {
    create: () => AutoMovieArchetypePackingTools.create({ location: { file: "src/executable/cases/packingToolsCases.ts", line: 149, column: 19 }, kind: "packingTapeDispenser", ...REF.packingTapeDispenser, length: 0.12 }),
    refused: true,
  },
};
