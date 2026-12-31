import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { GLOVE_REFERENCE } from "../../internal/wearable-geometry/GLOVE_REFERENCE";
import { GYM_INPUTS } from "./internal/GYM_INPUTS";
import { AutoMovieArchetypeBoxingGlove } from "../../templates/gym/AutoMovieArchetypeBoxingGlove";
import { AutoMovieArchetypePlyoBox } from "../../templates/gym/AutoMovieArchetypePlyoBox";
import { AutoMovieArchetypeGlove } from "../../templates/sport/equipment/AutoMovieArchetypeGlove";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { asPartCase } from "./internal/asPartCase";
import { faultyCases } from "./internal/faultyCases";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

/** One inch, metres. */
const INCH: number = AutoMovieArchetypeUnits.INCH;

/** The avoirdupois ounce, kilograms. */
const OUNCE: number = 0.028349523125;

function boxingGloveOf(
  weight: AutoMovieArchetypeBoxingGlove.Weight,
  ounces: number,
): IArchetypeCase {
  return {
    create: () => asPartCase("case", AutoMovieArchetypeBoxingGlove.part({ ...GYM_INPUTS.boxing, weight }), { seed: 1 }),
    promises: [
      {
        name: "the glove weighs its named ounces",
        read: { type: "mass" },
        equals: ounces * OUNCE,
        within: 1e-9,
      },
    ],
  };
}

/** A child's glove by its author's own measures, worn on the right hand. */
const CHILD = {
  rules: "free",
  hand: "right",
  webStraps: 3,
  massKg: 0.3,
  thickness: 0.056,
  length: 0.24,
  width: 0.15,
  middleLength: 0.235,
  ringLength: 0.22,
  littleLength: 0.18,
  thumbLength: 0.16,
  thumbWidth: 0.036,
  heelLength: 0.05,
  fingerRoot: 0.12,
  webTop: 0.08,
  webBottom: 0.05,
  webDepth: 0.08,
  leather: 0.003,
  corner: 0.008,
  pocketWidth: 0.08,
  pocketLength: 0.07,
  foldAngle: 130,
} as const satisfies Partial<AutoMovieArchetypeGlove.IPartParams>;

/** A fielder's glove with changes laid over its author's two measures. */
function gloveOf(
  change: Partial<AutoMovieArchetypeGlove.IPartParams>,
) {
  return asPartCase("case", AutoMovieArchetypeGlove.part({
    massKg: 0.6,
    thickness: 0.07,
    kind: "fielder",
    ...change,
  }), { seed: 1 });
}

/** The boxes, boxing gloves and ball gloves a session trains with. */
export const trainingCases: Readonly<Record<string, IArchetypeCase>> = {
  "plyo-box": {
    create: () =>
      asPartCase("case", AutoMovieArchetypePlyoBox.part({
        height: GYM_INPUTS.plyo.height,
        width: GYM_INPUTS.plyo.width,
        depth: GYM_INPUTS.plyo.depth,
        massKg: GYM_INPUTS.plyo.mass,
      }), { seed: 1 }),
    promises: [
      {
        name: "the box stands on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["box"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the jumping surface is the set height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "y",
        },
        equals: 0.6,
        within: 1e-9,
      },
      {
        name: "the box is centred across the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["box"], align: { x: "center" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the surface is as wide as the box",
        read: { type: "size", site: "top", of: "width" },
        equals: GYM_INPUTS.plyo.width,
        within: 1e-9,
      },
      {
        name: "the surface is as deep as the box",
        read: { type: "size", site: "top", of: "depth" },
        equals: GYM_INPUTS.plyo.depth,
        within: 1e-9,
      },
    ],
  },
  "plyo-box-without-height": {
    create: () => asPartCase("case", AutoMovieArchetypePlyoBox.part({
      width: GYM_INPUTS.plyo.width,
      depth: GYM_INPUTS.plyo.depth,
      massKg: GYM_INPUTS.plyo.mass,
      height: 0,
    }), { seed: 1 }),
    faults: "The box has a height to jump to.",
  },
  "boxing-glove-8-oz": boxingGloveOf("8oz", 8),
  "boxing-glove-10-oz": boxingGloveOf("10oz", 10),
  "boxing-glove-12-oz": boxingGloveOf("12oz", 12),
  "boxing-glove-on-its-palm": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeBoxingGlove.part({ ...GYM_INPUTS.boxing, height: 0.15, cuff: 0.09 }), { seed: 2 }),
    promises: [
      {
        name: "the glove lies on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["fist"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the fist is the IBA's 20 cm long, forward of the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["fist"], align: { z: "max" } },
          along: "z",
        },
        equals: 0.2,
        within: 1e-9,
      },
      {
        name: "the cuff runs back from the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["cuff"], align: { z: "min" } },
          along: "z",
        },
        equals: -0.09,
        within: 1e-9,
      },
      {
        name: "the cuff is narrower than the fist",
        read: { type: "extent", parts: ["cuff"], along: "x" },
        most: 0.129,
        within: 1e-9,
      },
      {
        name: "the face that strikes is at the fist's front",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "z",
        },
        equals: 0.2,
        within: 1e-9,
      },
      {
        name: "the face points forward",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the hand goes in from behind, at the fist's middle",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "wear" },
          along: "z",
        },
        equals: 0.1,
        within: 1e-9,
      },
    ],
  },
  "fielder-glove": {
    create: () => asPartCase("case", AutoMovieArchetypeGlove.part({ massKg: 0.6, thickness: 0.07, kind: "fielder" }), { seed: 21 }),
    promises: [
      {
        name: "the fielder's glove is the 13 in the rules allow from tip to heel",
        read: { type: "extent", along: "z" },
        equals: 13 * INCH,
        within: 1e-9,
      },
      {
        name: "the fielder's glove is the 7 3/4 in wide across its fingers the rules allow",
        read: {
          type: "extent",
          parts: ["index", "middle", "ring", "little"],
          along: "x",
        },
        equals: GLOVE_REFERENCE.fielder.width,
        within: 1e-9,
      },
      {
        name: "the glove lies flat on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["back"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the hand goes in at the glove's heel, behind its middle",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "hand" },
          along: "z",
        },
        equals: -6.5 * INCH,
        within: 1e-9,
      },
      {
        name: "the pocket lies on top of the glove",
        read: {
          type: "distance",
          from: { parts: ["glove"], align: { y: "max" } },
          to: { site: "pocket" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the pocket reaches the palm's edge beside the web",
        read: {
          type: "distance",
          from: { parts: ["glove"], align: { x: "max" } },
          to: { site: "pocket" },
          along: "x",
        },
        equals: (-GLOVE_REFERENCE.fielder.width) / 4,
        within: 1e-9,
      },
      {
        name: "the open glove lies half as high as it is thick when closed",
        read: { type: "extent", along: "y" },
        equals: 0.035,
        within: 1e-9,
      },
      {
        name: "the web leaves 3 1/2 in between the palm and the thumb at the crotch",
        read: { type: "extent", parts: ["crotch"], along: "x" },
        equals: GLOVE_REFERENCE.fielder.webBottom,
        within: 1e-9,
      },
      MASS_PROMISE,
    ],
  },
  "fielder-glove-shut": {
    create: () => gloveOf({}),
    state: travelEndState("fold"),
    promises: [
      travelPromise("fold"),
      {
        name: "the shut glove is as thick as its author measured it",
        read: { type: "extent", along: "y" },
        equals: 0.07,
        within: 1e-9,
      },
      {
        name: "the thumb lies over the fingers",
        read: {
          type: "distance",
          from: { parts: ["glove"], align: { x: "max" } },
          to: { parts: ["thumbPalm"], align: { x: "max" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "child-glove-on-the-right-hand": {
    create: () => gloveOf(CHILD),
    promises: [
      {
        name: "a child's glove is as long as its author measured it",
        read: { type: "extent", along: "z" },
        equals: CHILD.length,
        within: 1e-9,
      },
      {
        name: "a right glove's thumb lies on the other side",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["thumbPalm"], align: { x: "max" } },
          along: "x",
        },
        equals: -CHILD.width / 2,
        within: 1e-9,
      },
      {
        name: "the pocket is as wide as its author measured it",
        read: {
          type: "distance",
          from: { parts: ["glove"], align: { x: "min" } },
          to: { site: "pocket" },
          along: "x",
        },
        equals: CHILD.pocketWidth / 2,
        within: 1e-9,
      },
      MASS_PROMISE,
    ],
  },
  "child-glove-shut": {
    create: () => gloveOf(CHILD),
    state: travelEndState("fold"),
    promises: [
      {
        name: "the shut glove keeps its author's opening",
        read: { type: "travel", joint: "fold" },
        equals: CHILD.foldAngle,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(gloveOf, {
    "glove-longer-than-the-rules": [
      { length: 0.34 },
      "a finger's tip to the heel not more than 13 in",
    ],
    "glove-web-past-the-thumb": [
      { webDepth: 0.13 },
      "The web is sewn to the thumb below its tip.",
    ],
    "glove-without-room-for-a-hand": [
      { leather: 0.012 },
      "A layer holds two leathers and the room between them.",
    ],
    "glove-pocket-past-the-palm": [
      { pocketLength: 0.2 },
      "over the edge of a face of",
    ],
    "glove-folded-past-shut": [
      { foldAngle: 190 },
      "A glove folded by 180 degrees is shut.",
    ],
    "mitt-with-a-ring-finger": [
      { kind: "catcher", thickness: 0.09, width: 0.18, ringLength: 0.25 },
      OTHER_KIND_REASON,
    ],
    "mitt-without-a-width": [
      { kind: "catcher", thickness: 0.09 },
      "Measure across the mitt.",
    ],
  }),
  "catcher-mitt": {
    create: () => asPartCase("case", AutoMovieArchetypeGlove.part({ massKg: 0.8, thickness: 0.09, width: 0.18, kind: "catcher" }), { seed: 21 }),
    promises: [
      {
        name: "the mitt is the 15 1/2 in the rules allow from top to bottom",
        read: { type: "extent", along: "z" },
        equals: GLOVE_REFERENCE.catcher.length,
        within: 1e-9,
      },
      {
        name: "the mitt's one finger section is as wide as its palm",
        read: { type: "extent", parts: ["fingers"], along: "x" },
        equals: 0.18,
        within: 1e-9,
      },
    ],
  },
};
