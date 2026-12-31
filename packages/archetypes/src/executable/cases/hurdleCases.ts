import { HURDLE_REFERENCE } from "../../internal/track-apparatus/HURDLE_REFERENCE";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeHurdle } from "../../templates/sport/field/AutoMovieArchetypeHurdle";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { asPartCase } from "./internal/asPartCase";
import { partReaches } from "./internal/partReaches";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

/** A low hurdle for training, every size its author's. */
const TRAINING: AutoMovieArchetypeHurdle.IPartParams = {
  height: 0.5,
  width: 0.8,
  massKg: 3,
  footLength: 0.4,
  postThickness: 0.025,
  barHeight: 0.04,
  barDepth: 0.016,
  barEdge: 0.005,
  railHeight: 0.2,
  weightKg: 0.6,
  weightLength: 0.08,
  weightHeight: 0.05,
  weightSetback: 0.25,
};

/**
 * The men's 110 m sprint hurdle: 1.067 m high, 1.2 m wide, its counterweights
 * set for that height.
 */
const SPRINT = {
  kind: "men110",
  height: 1.067,
  width: 1.2,
  footLength: SPORT_INPUTS.hurdle.footLength,
  postThickness: SPORT_INPUTS.hurdle.postThickness,
  barDepth: SPORT_INPUTS.hurdle.barDepth,
  massKg: SPORT_INPUTS.hurdle.mass,
  weightSetback: 0.5,
} satisfies AutoMovieArchetypeHurdle.IPartParams;

/** The track hurdles, which stand across a lane. */
export const hurdleCases: Readonly<Record<string, IArchetypeCase>> = {
  "hurdle-men-110-m": {
    create: () => asPartCase("case", AutoMovieArchetypeHurdle.part(SPRINT), { seed: 5 }),
    promises: [
      {
        name: "the top bar's top is the race's height above the track",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["bar"], align: { y: "max" } },
          along: "y",
        },
        equals: 1.067,
        within: 1e-9,
      },
      {
        name: "the top bar spans the drawn width",
        read: { type: "extent", parts: ["bar"], along: "x" },
        equals: 1.2,
        within: 1e-9,
      },
      {
        name: "the top bar is centred over the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["bar"], align: { x: "center" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the ledge runs the bar's length",
        read: { type: "size", site: "top", of: "length" },
        equals: 1.2,
        within: 1e-9,
      },
      {
        name: "the ledge sits at the bar's top",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "y",
        },
        equals: 1.067,
        within: 1e-9,
      },
      {
        name: "the left upright's outside is the bar's left end",
        read: {
          type: "distance",
          from: { parts: ["bar"], align: { x: "min" } },
          to: { parts: ["leftUpright"], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the right upright's outside is the bar's right end",
        read: {
          type: "distance",
          from: { parts: ["bar"], align: { x: "max" } },
          to: { parts: ["rightUpright"], align: { x: "max" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "each upright reaches up to the bar's underside",
        read: {
          type: "distance",
          from: { parts: ["bar"], align: { y: "min" } },
          to: { parts: ["leftUpright", "rightUpright"], align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "each foot stands on the track",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftFoot", "rightFoot"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the feet reach from the bar toward the runner, no more than World Athletics' 0.70 m (Technical Rules 22.1 and 22.3)",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftFoot", "rightFoot"], align: { z: "min" } },
          along: "z",
        },
        least: -0.7,
        most: -0.3,
        within: 1e-9,
      },
      {
        name: "the grip on the bar is turned to the runner's side",
        read: { type: "angle", from: { site: "bar", axis: "y" }, to: "z" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the grip's line runs along the bar",
        read: { type: "angle", from: { site: "bar", axis: "x" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the grip's opening is the bar's depth",
        read: { type: "size", site: "bar", of: "aperture" },
        equals: SPRINT.barDepth,
        within: 1e-9,
      },
      MASS_PROMISE,
      {
        // The hurdle turns about the far end of its feet, so the force at the
        // bar's top times 1.067 m is the hurdle's weight of 10 kg times this.
        name: "it takes the weight of 3.6 to 4 kg at the top bar to tilt the hurdle (Technical Rule 22.2)",
        read: {
          type: "distance",
          from: { parts: ["leftFoot"], align: { z: "max" } },
          to: { centreOfMass: true },
          along: "z",
        },
        least: (-4 * 1.067) / 10,
        most: (-3.6 * 1.067) / 10,
      },
    ],
  },
  "hurdle-training": {
    create: () => asPartCase("case", AutoMovieArchetypeHurdle.part(TRAINING), { seed: 1 }),
    promises: [
      MASS_PROMISE,
      spanPromise("x", "width", ["bar"]),
      spanPromise("y", "barHeight", ["bar"]),
      spanPromise("z", "barDepth", ["bar"]),
      spanPromise("z", "footLength", ["leftFoot"]),
      spanPromise("z", "weightLength", ["leftWeight"]),
      spanPromise("y", "weightHeight", ["leftWeight"]),
      spanPromise("x", "postThickness", ["rightUpright"]),
      partReaches("bar", "y", "max", 0.5),
      partReaches("crossRail", "y", "center", 0.2),
      partReaches("leftFoot", "z", "max", 0.0125),
      partReaches("leftWeight", "y", "min", 0.025),
      partReaches("leftWeight", "z", "center", -0.25),
      partReaches("leftWeight", "x", "center", -0.3875),
    ],
  },
  "hurdle-weights-apart": {
    create: () => asPartCase("case", AutoMovieArchetypeHurdle.part(TRAINING), { seed: 1 }),
    state: travelEndState({ leftWeight: "travel", rightWeight: "reverse" }),
    promises: [
      travelPromise("leftWeight"),
      travelPromise("rightWeight", "reverse"),
      partReaches("leftWeight", "z", "min", 0.0125 - HURDLE_REFERENCE.weightSetback),
      partReaches("rightWeight", "z", "max", -0.0125),
    ],
  },
  ...faultyCases(
    (changes: Partial<AutoMovieArchetypeHurdle.IPartParams>) =>
      asPartCase("case", AutoMovieArchetypeHurdle.part({ ...SPRINT, ...changes }), { seed: 1 }),
    {
      "hurdle-base-beyond-the-rule": [{ footLength: 0.8 }, "a base 0.70 m long at most"],
      "hurdle-bar-beyond-the-rule": [{ barHeight: 0.09 }, "the top bar 70 mm high, within 5 mm"],
      "hurdle-cross-bar-in-the-top-bar": [{ railHeight: 1 }, "crossRail enters"],
      "hurdle-cross-bar-over-the-top-bar": [
        { railHeight: 1.2 },
        "The cross bar lies lower than the top bar's top.",
      ],
      "hurdle-cross-bar-in-the-ground": [{ railHeight: 0.005 }, "crossRail reaches"],
      "hurdle-of-its-author-without-a-height": [
        { ...TRAINING, kind: undefined, height: undefined },
        "The top bar lies above the track.",
      ],
    },
  ),
  "hurdle-underweight": {
    create: () => asPartCase("case", AutoMovieArchetypeHurdle.part({ ...SPRINT, massKg: 9 }), { seed: 5 }),
    faults: "Value outside World Athletics TR22 hurdle minimum mass",
  },
  "hurdle-height-off-the-race": {
    create: () => asPartCase("case", AutoMovieArchetypeHurdle.part({ ...SPRINT, kind: "men110", height: 1.0 }), { seed: 5 }),
    faults: "1.067 m, with a 3 mm tolerance above and below",
  },
};
