import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { liesOn } from "./internal/liesOn";
import { padPromises } from "./internal/padPromises";
import { spanPromise } from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";

const { boxCutter, packingTapeDispenser } =
  AutoMovieArchetypePackingTools.REFERENCE;
const FILE = "src/executable/cases/packingToolsCases.ts";

type Changes = Partial<
  Record<AutoMovieArchetypePackingTools.Dimension, number>
>;

const cutter = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypePackingTools.create({
    location: { file: FILE, line: 21, column: 3 },
    kind: "boxCutter",
    ...boxCutter,
    ...changes,
  });

const dispenser = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypePackingTools.create({
    location: { file: FILE, line: 29, column: 3 },
    kind: "packingTapeDispenser",
    ...packingTapeDispenser,
    ...changes,
  });

const refuse = (create: () => IAutoMovieModelDeclaration): IArchetypeCase => ({
  create,
  refused: true,
});

/** What a packer needs of the box cutter and the packing-tape dispenser. */
export const packingToolsCases: Readonly<Record<string, IArchetypeCase>> = {
  "packing-tools-box-cutter-rest": {
    create: () => cutter(),
    promises: [
      RESTING_PROMISE,
      spanPromise("z", "bodyLength", ["body"]),
      spanPromise("x", "bodyWidth", ["body"]),
      spanPromise("y", "bodyThickness", ["body"]),
      liesOn("slider", "body"),
      liesOn("stem", "blade"),
      facingPromise("bladeTip", "z", 0),
      facingPromise("grip", "y", 180),
      {
        name: "the retracted blade ends at the nose",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { z: "max" } },
          to: { site: "bladeTip" },
          along: "z",
        },
        equals: 0,
      },
      {
        name: "the blade lies free in its channel",
        read: { type: "gap", from: ["blade"], to: ["body"] },
        least: 1e-4,
      },
      {
        name: "the hand holds the body behind the slider",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { z: "min" } },
          to: { parts: ["slider"], align: { z: "min" } },
          along: "z",
        },
        equals: { read: { type: "size", site: "grip", of: "length" } },
      },
    ],
  },
  "packing-tools-box-cutter-extended": {
    create: () => cutter(),
    state: { bladeSlider: boxCutter.sliderTravel },
    promises: [
      travelPromise("bladeSlider"),
      ...padPromises("bladeSliderPad", "slider", "y", "max", 0.3 * boxCutter.sliderRise),
      {
        name: "the thumb's place goes with the slider",
        read: {
          type: "distance",
          from: { parts: ["slider"], align: { z: "min" } },
          to: { site: "bladeSliderPad" },
          along: "z",
        },
        equals: boxCutter.sliderLength / 2,
      },
      {
        name: "the blade stands out of the nose by the slider's travel",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { z: "max" } },
          to: { site: "bladeTip" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "sliderTravel" } },
      },
      {
        name: "the slider stops at the nose",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { z: "max" } },
          to: { parts: ["slider"], align: { z: "max" } },
          along: "z",
        },
        equals: 0,
      },
    ],
  },
  "packing-tools-box-cutter-foreign-dimension": refuse(() =>
    cutter({ rollDiameter: packingTapeDispenser.rollDiameter }),
  ),
  "packing-tools-box-cutter-overlong-travel": refuse(() =>
    cutter({ sliderTravel: 0.12, bladeLength: 0.155 }),
  ),
  "packing-tools-box-cutter-overlong-blade": refuse(() =>
    cutter({ bladeLength: 0.17 }),
  ),
  "packing-tools-box-cutter-short-blade": refuse(() =>
    cutter({ bladeLength: 0.05 }),
  ),
  "packing-tools-box-cutter-overwide-blade": refuse(() =>
    cutter({ bladeWidth: 0.034 }),
  ),
  "packing-tools-box-cutter-thick-blade": refuse(() =>
    cutter({ bladeThickness: 0.005 }),
  ),
  "packing-tools-box-cutter-overwide-slider": refuse(() =>
    cutter({ sliderWidth: 0.034 }),
  ),
  "packing-tools-box-cutter-narrow-blade": refuse(() =>
    cutter({ bladeWidth: 0.005 }),
  ),
  "packing-tools-dispenser-rest": {
    create: () => dispenser(),
    promises: [
      RESTING_PROMISE,
      spanPromise("z", "handleDepth", ["handle"]),
      spanPromise("x", "rollWidth", ["tape"]),
      liesOn("saddle", "handle"),
      facingPromise("handle", "z", 180),
      facingPromise("cutterEdge", "z", 0),
      facingPromise("tapeLead", "z", 0),
      {
        name: "the roll turns clear of the plate and the saddle",
        read: { type: "gap", from: ["roll"], to: ["plate", "saddle"] },
        least: 0.003,
      },
      {
        name: "the tape's free end reaches the teeth",
        read: {
          type: "distance",
          from: { site: "tapeLead" },
          to: { site: "cutterEdge" },
          along: "z",
        },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the tape's free end rises to the cutter",
        read: {
          type: "distance",
          from: { site: "tapeLead" },
          to: { parts: ["cutter"], align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "leadLength" }, times: 0.5 },
      },
      {
        name: "nothing stands ahead of the tape that meets the box",
        read: {
          type: "distance",
          from: { parts: null, align: { z: "max" } },
          to: { site: "tapeLead" },
          along: "z",
        },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "packing-tools-dispenser-taping": {
    create: () => dispenser(),
    state: { roller: -360 },
    promises: [
      {
        name: "one turn of the roller draws its own girth off the roll",
        read: { type: "travel", joint: "tapeRoll" },
        equals:
          (360 * packingTapeDispenser.rollerDiameter) /
          packingTapeDispenser.rollDiameter,
      },
      facingPromise("tapeLead", "z", 0),
    ],
  },
  "packing-tools-dispenser-foreign-dimension": refuse(() =>
    dispenser({ bladeLength: boxCutter.bladeLength }),
  ),
  "packing-tools-dispenser-empty-roll": refuse(() =>
    dispenser({ rollDiameter: 0.07 }),
  ),
  "packing-tools-dispenser-cutter-in-roller": refuse(() =>
    dispenser({ leadLength: 0.008 }),
  ),
  "packing-tools-dispenser-long-lead": refuse(() =>
    dispenser({ leadLength: 0.04 }),
  ),
  "packing-tools-dispenser-deep-cutter": refuse(() =>
    dispenser({ cutterDepth: 0.03 }),
  ),
  "packing-tools-dispenser-low-roller": refuse(() =>
    dispenser({ rollerDrop: 0.07 }),
  ),
  "packing-tools-dispenser-wide-handle": refuse(() =>
    dispenser({ handleWidth: 0.06 }),
  ),
};
