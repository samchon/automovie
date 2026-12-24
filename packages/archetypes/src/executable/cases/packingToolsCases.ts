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
> & { teeth?: number };

/** A slim cutter with every size of its own. */
const SLIM: Changes = {
  bodyLength: 0.13,
  bodyWidth: 0.022,
  bodyThickness: 0.013,
  bladeLength: 0.08,
  bladeWidth: 0.009,
  bladeThickness: 0.0004,
  sliderTravel: 0.035,
  sliderLength: 0.02,
  sliderWidth: 0.01,
  sliderRise: 0.004,
  cornerCut: 0.002,
  channelHeight: 0.0015,
  slitWidth: 0.003,
  mass: 0.03,
};

/** A small tape gun with every size of its own. */
const SMALL: Changes = {
  handleLength: 0.1,
  handleWidth: 0.028,
  handleDepth: 0.034,
  frameThickness: 0.003,
  rollDiameter: 0.09,
  rollWidth: 0.036,
  coreDiameter: 0.05,
  rollerDiameter: 0.018,
  rollerDrop: 0.03,
  leadLength: 0.018,
  tapeThickness: 0.0001,
  cutterDepth: 0.01,
  cutterThickness: 0.001,
  axleDiameter: 0.01,
  pinDiameter: 0.006,
  teeth: 9,
  mass: 0.4,
};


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
  "packing-tools-box-cutter-slim-extended": {
    create: () => cutter(SLIM),
    state: { bladeSlider: 0.035 },
    promises: [
      travelPromise("bladeSlider"),
      spanPromise("z", "bodyLength", ["body"]),
      spanPromise("x", "bladeWidth", ["blade"]),
      liesOn("slider", "body"),
      {
        name: "the blade stands out of the nose by the slider's travel",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { z: "max" } },
          to: { site: "bladeTip" },
          along: "z",
        },
        equals: 0.035,
      },
      {
        name: "the blade lies free in its channel",
        read: { type: "gap", from: ["blade"], to: ["body"] },
        least: 5e-4,
      },
      {
        name: "the stem lies free in its slit",
        read: { type: "gap", from: ["stem"], to: ["body"] },
        least: 3e-4,
      },
    ],
  },
  "packing-tools-box-cutter-tight-channel": refuse(() =>
    cutter({ channelHeight: 0.0004 }),
  ),
  "packing-tools-box-cutter-wide-slit": refuse(() =>
    cutter({ slitWidth: 0.016 }),
  ),
  "packing-tools-box-cutter-deep-corners": refuse(() =>
    cutter({ cornerCut: 0.012 }),
  ),
  "packing-tools-dispenser-small-taping": {
    // The roll turns by 90 degrees, so that a corner of its round stands on top.
    create: () => dispenser(SMALL),
    state: { roller: -450 },
    promises: [
      spanPromise("x", "rollWidth", ["tape"]),
      spanPromise("y", "rollDiameter", ["roll"]),
      {
        name: "a turn and a quarter of the roller draws as much of its girth off the roll",
        read: { type: "travel", joint: "tapeRoll" },
        equals: 90,
        within: 1e-9,
      },
      {
        name: "the cutter clears the roller and the roll",
        read: { type: "gap", from: ["cutter", "cutterBar"], to: ["roller", "roll"] },
        least: 0.001,
      },
    ],
  },
  "packing-tools-dispenser-axle-fills-the-core": refuse(() =>
    dispenser({ axleDiameter: 0.08 }),
  ),
  "packing-tools-dispenser-pin-fills-the-roller": refuse(() =>
    dispenser({ pinDiameter: 0.022 }),
  ),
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
