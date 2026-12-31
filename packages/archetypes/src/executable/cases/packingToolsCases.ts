import type { IAutoMoviePart } from "@automovie/interface";

import { AutoMovieArchetypePackingTools } from "../../templates/props/tool/AutoMovieArchetypePackingTools";
import type { IArchetypeCase } from "./IArchetypeCase";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { faultyCases } from "./internal/faultyCases";
import { liesOn } from "./internal/liesOn";
import { padPromises } from "./internal/padPromises";
import { spanPromise } from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";

const { boxCutter, packingTapeDispenser } =
  AutoMovieArchetypePackingTools.REFERENCE;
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


const cutter = (changes: Changes = {}): IAutoMoviePart =>
  AutoMovieArchetypePackingTools.part({
    kind: "boxCutter",
    ...boxCutter,
    ...changes,
    kg: changes.mass ?? boxCutter.mass,
  });

const dispenser = (changes: Changes = {}): IAutoMoviePart =>
  AutoMovieArchetypePackingTools.part({
    kind: "packingTapeDispenser",
    ...packingTapeDispenser,
    ...changes,
    kg: changes.mass ?? packingTapeDispenser.mass,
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
      facingPromise("tip", "z", 0),
      facingPromise("grip", "y", 180),
      {
        name: "the retracted blade ends at the nose",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { z: "max" } },
          to: { site: "tip" },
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
      ...padPromises("bladeSliderPush", "slider", "y", "max", 0.3 * boxCutter.sliderRise),
      {
        name: "the thumb's place goes with the slider",
        read: {
          type: "distance",
          from: { parts: ["slider"], align: { z: "min" } },
          to: { site: "bladeSliderPush" },
          along: "z",
        },
        equals: boxCutter.sliderLength / 2,
      },
      {
        name: "the blade stands out of the nose by the slider's travel",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { z: "max" } },
          to: { site: "tip" },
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
          to: { site: "tip" },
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
  ...faultyCases(cutter, {
    "packing-tools-box-cutter-tight-channel": [{ channelHeight: 0.0004 }, "The blade lies free in its channel."],
    "packing-tools-box-cutter-wide-slit": [{ slitWidth: 0.016 }, "The slider covers the slit."],
    "packing-tools-box-cutter-deep-corners": [{ cornerCut: 0.012 }, "The slider lies on the body's flat top."],
    "packing-tools-box-cutter-foreign-dimension": [
      { rollDiameter: packingTapeDispenser.rollDiameter }, OTHER_KIND_REASON,
    ],
    "packing-tools-box-cutter-overlong-travel": [
      { sliderTravel: 0.14, bladeLength: 0.155 }, "The slider still holds the blade at full travel.",
    ],
    "packing-tools-box-cutter-overlong-blade": [
      { bladeLength: 0.17 }, "The retracted blade lies inside the body.",
    ],
    "packing-tools-box-cutter-overwide-blade": [
      { bladeWidth: 0.034 }, "The blade's channel leaves the body its side walls.",
    ],
    "packing-tools-box-cutter-thick-blade": [
      { bladeThickness: 0.005 }, "The blade's channel lies between the body's faces.",
    ],
    "packing-tools-box-cutter-narrow-blade": [
      { bladeWidth: 0.005 }, "The slit is narrower than the blade it keeps in.",
    ],
  }),
  "packing-tools-dispenser-rest": {
    create: () => dispenser(),
    promises: [
      RESTING_PROMISE,
      spanPromise("z", "handleDepth", ["handle"]),
      spanPromise("x", "rollWidth", ["tape"]),
      liesOn("saddle", "handle"),
      facingPromise("grip", "z", 180),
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
  ...faultyCases(dispenser, {
    "packing-tools-dispenser-axle-fills-the-core": [{ axleDiameter: 0.08 }, "The hub is wound round its axle."],
    "packing-tools-dispenser-pin-fills-the-roller": [{ pinDiameter: 0.022 }, "The rubber stands round its pin."],
    "packing-tools-dispenser-foreign-dimension": [{ bladeLength: boxCutter.bladeLength }, OTHER_KIND_REASON],
    "packing-tools-dispenser-empty-roll": [{ rollDiameter: 0.07 }, "Tape is wound round the core."],
    "packing-tools-dispenser-cutter-in-roller": [{ leadLength: 0.008 }, " into roller"],
    "packing-tools-dispenser-long-lead": [
      { leadLength: 0.04 }, "The tape's free end stays below the hub's axis.",
    ],
    "packing-tools-dispenser-deep-cutter": [{ cutterDepth: 0.03 }, " into roll"],
    "packing-tools-dispenser-low-roller": [
      { rollerDrop: 0.07 }, "The roller hangs no lower than the frame that holds it.",
    ],
  }),
  "packing-tools-dispenser-wide-handle": {
    create: () => dispenser({ handleWidth: 0.06 }),
    promises: [RESTING_PROMISE],
  },
};
