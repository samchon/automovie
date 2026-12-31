import { RACKET_REFERENCE } from "../../internal/racquet-geometry/RACKET_REFERENCE";
import { CLUB_BUILD_MODELS } from "../../internal/stage-prop-geometry/CLUB_BUILD_MODELS";
import { LONG_TOOL_INPUTS } from "./internal/LONG_TOOL_INPUTS";
import { OWN_LONG_TOOL_INPUTS } from "./internal/OWN_LONG_TOOL_INPUTS";
import { MICROPHONE_INPUTS } from "./internal/MICROPHONE_INPUTS";
import { TOOL_INPUTS } from "./internal/TOOL_INPUTS";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeMicrophone } from "../../templates/music/AutoMovieArchetypeMicrophone";
import { AutoMovieArchetypeBroom } from "../../templates/props/tool/AutoMovieArchetypeBroom";
import { AutoMovieArchetypeHammer } from "../../templates/props/tool/AutoMovieArchetypeHammer";
import { AutoMovieArchetypeShuttlecock } from "../../templates/sport/AutoMovieArchetypeShuttlecock";
import { AutoMovieArchetypeBaseballBat } from "../../templates/sport/equipment/AutoMovieArchetypeBaseballBat";
import { AutoMovieArchetypeRacket } from "../../templates/sport/equipment/AutoMovieArchetypeRacket";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { faultyCases } from "./internal/faultyCases";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { asPartCase } from "./internal/asPartCase";

/** The model reaches from height zero up to the stated dimension. */
function upright(dimension: string): readonly IArchetypePromise[] {
  return [
    {
      name: "the butt or head rests at height zero",
      read: {
        type: "distance",
        from: { at: {} },
        to: { parts: null, align: { y: "min" } },
        along: "y",
      },
      equals: 0,
      within: 1e-9,
    },
    {
      name: `the model is as tall as its ${dimension}`,
      read: {
        type: "distance",
        from: { at: {} },
        to: { parts: null, align: { y: "max" } },
        along: "y",
      },
      equals: { read: { type: "dimension", id: dimension } },
      within: 1e-9,
    },
  ];
}

/** A child's tennis racket by its author's own measures. */
const CHILD_RACKET = {
  model: "specimen",
  length: 0.6,
  headWidth: 0.24,
  headLength: 0.3,
  gripDiameter: 0.028,
  mass: 0.22,
  thickness: 0.022,
  handleLength: 0.16,
  neckRadius: 0.008,
  rimWidth: 0.01,
  stringGauge: 0.0015,
  mains: 14,
  crosses: 17,
  shoulderAngle: 40,
} as const satisfies Partial<AutoMovieArchetypeRacket.IParams>;

/** That racket with changes laid over its measures. */
function racketOf(
  change: Partial<AutoMovieArchetypeRacket.IParams>,
): ReturnType<typeof asPartCase> {
  return asPartCase("case", AutoMovieArchetypeRacket.part({
    kind: "tennis",
    ...CHILD_RACKET,
    ...change,
  }), { seed: 7 });
}

/** A broom of an author's own sizes throughout. */
function ownBroom(change: Partial<AutoMovieArchetypeBroom.IPartParams>) {
  return AutoMovieArchetypeBroom.part({ ...OWN_LONG_TOOL_INPUTS.broom, kg: OWN_LONG_TOOL_INPUTS.broom.mass, ...change });
}

/** The facts that make each swung or hand-held implement right. */
export const swungCases: Readonly<Record<string, IArchetypeCase>> = {
  "swung-broom": {
    create: () => asPartCase("case", AutoMovieArchetypeBroom.part({ ...LONG_TOOL_INPUTS.broom, kg: LONG_TOOL_INPUTS.broom.mass }), { seed: 1 }),
    promises: [
      ...upright("length"),
      {
        name: "the head is the broom's widest part; its width is authored",
        read: { type: "extent", along: "x" },
        equals: { read: { type: "extent", along: "x", parts: ["head"] } },
        within: 1e-9,
      },
      {
        name: "the sweeping face is at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the face sweeps the head's full width",
        read: { type: "size", site: "face", of: "width" },
        equals: { read: { type: "extent", along: "x", parts: ["head"] } },
        within: 1e-9,
      },
      {
        name: "the hands hold the bare shaft from the head's top to the shaft's end",
        read: { type: "size", site: "grip", of: "length" },
        equals: {
          read: {
            type: "distance",
            from: { parts: ["head"], align: { y: "max" } },
            to: { parts: ["shaft"], align: { y: "max" } },
            along: "y",
          },
        },
        within: 1e-9,
      },
    ],
  },
  "swung-broom-of-its-author": {
    create: () => ownBroom({}),
    promises: [
      ...upright("length"),
      {
        name: "the block stands on its bristles",
        read: { type: "extent", along: "y", parts: ["bristles"] },
        equals: OWN_LONG_TOOL_INPUTS.broom.bristle,
        within: 1e-9,
      },
      {
        name: "every tuft reaches from the floor to the block",
        each: "tuftA-",
        read: { type: "extent", along: "y", parts: ["$"] },
        equals: OWN_LONG_TOOL_INPUTS.broom.bristle,
        within: 1e-9,
      },
      {
        name: "the block is as deep as stated",
        read: { type: "extent", along: "z", parts: ["head"] },
        equals: { read: { type: "dimension", id: "headDepth" } },
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(ownBroom, {
    "swung-broom-of-bristles-alone-faulty": [
      { bristle: 0.11 },
      "Value outside The bristles stand in a block.",
    ],
    "swung-broom-held-by-its-head-faulty": [
      { lowerGripHeight: 0.1 },
      "Value outside Measure this implement in metres.",
    ],
  }),
  "swung-hammer": {
    create: () => asPartCase("case", AutoMovieArchetypeHammer.part({ ...TOOL_INPUTS.hammer, kg: TOOL_INPUTS.hammer.mass }), { seed: 1 }),
    promises: [
      ...upright("length"),
      {
        name: "the head sits across the handle's top",
        read: {
          type: "distance",
          from: { parts: ["handle"], align: { y: "max" } },
          to: { parts: ["head"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the steel head outweighs the larger handle",
        read: { type: "mass", parts: ["head"] },
        least: { read: { type: "mass", parts: ["handle"] } },
      },
      {
        name: "the striking face looks out along +Z",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the striking face lies on the head's +Z end",
        read: { type: "distance", from: { at: {} }, to: { site: "face" }, along: "z" },
        equals: {
          read: {
            type: "distance",
            from: { at: {} },
            to: { parts: ["head"], align: { z: "max" } },
            along: "z",
          },
        },
        within: 1e-9,
      },
    ],
  },
  "swung-tennis-racket": {
    create: () => asPartCase("case", AutoMovieArchetypeRacket.part({ kind: "tennis", ...SPORT_INPUTS.tennis }), { seed: 7 }),
    promises: [
      ...upright("length"),
      {
        name: "the sweet spot is half a head below the top",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "sweetSpot" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "length" },
          plus: {
            read: { type: "dimension", id: "headLength" },
            times: -0.5,
          },
        },
        within: 1e-9,
      },
      {
        name: "the ball meets the strings within the frame, a string ahead of its middle",
        read: { type: "distance", from: { at: {} }, to: { site: "face" }, along: "z" },
        equals: RACKET_REFERENCE.tennis.stringGauge,
        within: 1e-9,
      },
      {
        name: "the strings end at the frame",
        read: { type: "extent", along: "x", parts: ["strings"] },
        equals: {
          read: { type: "dimension", id: "headWidth" },
          plus: { read: { type: "dimension", id: "rimWidth" }, times: -2 },
        },
        within: 0.001,
      },
      MASS_PROMISE,
    ],
  },
  "swung-tennis-racket-of-a-child": {
    create: () => racketOf({}),
    promises: [
      ...upright("length"),
      {
        name: "the head is as wide as its author measured it",
        read: { type: "extent", along: "x", parts: ["head"] },
        equals: CHILD_RACKET.headWidth,
        within: 1e-3,
      },
      {
        name: "the strings are as thick as their author measured them",
        read: { type: "distance", from: { at: {} }, to: { site: "face" }, along: "z" },
        equals: CHILD_RACKET.stringGauge,
        within: 1e-9,
      },
      MASS_PROMISE,
    ],
  },
  "swung-tennis-racket-of-a-maker-with-its-own-width": {
    create: () =>
      racketOf({ model: "published", length: 0.7, mass: 0.3, gripDiameter: 0.034 }),
    promises: [
      {
        name: "the head is as wide as stated, not as the published racket's",
        read: { type: "extent", along: "x", parts: ["head"] },
        equals: CHILD_RACKET.headWidth,
        within: 1e-3,
      },
    ],
  },
  "swung-tennis-racket-by-its-grip-size": {
    create: () => racketOf({ gripDiameter: undefined, gripCircumference: 0.09 }),
    promises: [
      {
        name: "the hand closes on the handle's width",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: 0.09 / Math.PI,
        within: 1e-9,
      },
    ],
  },
  "swung-badminton-racket": {
    create: () => asPartCase("case", AutoMovieArchetypeRacket.part({ kind: "badminton", ...SPORT_INPUTS.badminton }), { seed: 7 }),
    promises: [
      ...upright("length"),
      {
        name: "the frame is the 230 mm wide the law allows",
        read: { type: "extent", along: "x", parts: ["head"] },
        equals: RACKET_REFERENCE.badminton.headWidth,
        within: 1e-9,
      },
      {
        name: "a shaft as thick as the frame is deep joins it to the handle",
        read: { type: "extent", along: "x", parts: ["throat"] },
        equals: SPORT_INPUTS.badminton.thickness,
        within: 1e-3,
      },
      MASS_PROMISE,
    ],
  },
  "swung-squash-racket-with-a-split-throat": {
    create: () => asPartCase("case", AutoMovieArchetypeRacket.part({ kind: "squash", ...SPORT_INPUTS.squash, massKg: SPORT_INPUTS.squash.mass, throat: "split", neckRadius: 0.01 }), { seed: 7 }),
    promises: [
      ...upright("length"),
      {
        name: "a hand can close on the left arm",
        read: { type: "distance", from: { at: {} }, to: { site: "throat" }, along: "x" },
        most: -0.005,
      },
      MASS_PROMISE,
    ],
  },
  "swung-racket-of-no-sport-with-a-core": {
    create: () => racketOf({ kind: undefined, build: "core", throat: "split", stringGauge: undefined }),
    promises: [
      ...upright("length"),
      {
        name: "the head is as wide as its author measured it",
        read: { type: "extent", along: "x", parts: ["head"] },
        equals: CHILD_RACKET.headWidth,
        within: 1e-3,
      },
      MASS_PROMISE,
    ],
  },
  "swung-table-tennis-bat": {
    create: () => asPartCase("case", AutoMovieArchetypeRacket.part({ kind: "tableTennis", ...SPORT_INPUTS.tableTennis, massKg: SPORT_INPUTS.tableTennis.mass }), { seed: 7 }),
    promises: [
      ...upright("length"),
      {
        name: "the blade and both rubbers are as thick as the author measured the bat",
        read: { type: "extent", along: "z", parts: ["head", "frontRubber", "backRubber"] },
        equals: SPORT_INPUTS.tableTennis.thickness,
        within: 1e-9,
      },
      {
        name: "the ball meets the front rubber",
        read: {
          type: "distance",
          from: { parts: ["frontRubber"], align: { z: "max" } },
          to: { site: "face" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      MASS_PROMISE,
    ],
  },
  "swung-padel-racket": {
    create: () => asPartCase("case", AutoMovieArchetypeRacket.part({ kind: "padel", ...SPORT_INPUTS.padel }), { seed: 7 }),
    promises: [
      ...upright("length"),
      {
        name: "a hole runs through the middle of the face",
        read: {
          type: "crossings",
          from: { site: "face", offset: { y: 0.05 } },
          to: { site: "face", offset: { y: -0.1 } },
        },
        equals: 0,
      },
      {
        name: "the face is whole between two holes",
        read: {
          type: "crossings",
          from: { site: "face", offset: { x: 0.011, y: 0.05 } },
          to: { site: "face", offset: { x: 0.011, y: -0.1 } },
        },
        equals: 2,
      },
      MASS_PROMISE,
    ],
  },
  "swung-padel-racket-two-hole-rings": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeRacket.part(
        { kind: "padel", ...SPORT_INPUTS.padel, holeRings: 2 }), { seed: 7 }),
    promises: [
      ...upright("length"),
      {
        name: "a hole still runs through the middle of the face",
        read: {
          type: "crossings",
          from: { site: "face", offset: { y: 0.05 } },
          to: { site: "face", offset: { y: -0.1 } },
        },
        equals: 0,
      },
      MASS_PROMISE,
    ],
  },
  ...faultyCases(racketOf, {
    "racket-longer-than-the-rules": [{ length: 0.75 }, "at most 73.7 cm long"],
    "racket-wider-than-the-rules": [
      { headWidth: 0.33 },
      "the hitting surface at most 29.2 cm wide",
    ],
    "racket-without-room-between-head-and-handle": [{ length: 0.44, throat: "shaft", shoulderAngle: undefined }, "enters"],
    "racket-neck-wider-than-its-grip": [
      { neckRadius: 0.02 },
      "The neck must fit within the grip.",
    ],
    "racket-with-more-strings-than-its-opening": [
      { mains: 160 },
      "The opening must accommodate all main strings.",
    ],
    "racket-of-a-maker-with-a-thicker-grip": [
      { model: "published", headWidth: undefined, headLength: undefined, length: 0.7, mass: 0.3, gripDiameter: 0.04 },
      "grip sizes 4 to 4 1/2 in round",
    ],
    "racket-with-a-rubber": [{ rubberThickness: 0.004 }, OTHER_KIND_REASON],
    "racket-specimen-without-a-width": [
      { headWidth: undefined },
      "The head has a width.",
    ],
  }),
  "swung-shuttlecock": {
    create: () => asPartCase("case", AutoMovieArchetypeShuttlecock.part({ ...SPORT_INPUTS.shuttlecock }), { seed: 7 }),
    promises: [
      {
        name: "the racket meets the nose at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the hand closes on the cork one radius up",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "grip" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "corkDiameter" },
          times: 0.5,
        },
        within: 1e-9,
      },
    ],
  },
  "swung-baseball-bat": {
    create: () => AutoMovieArchetypeBaseballBat.part({ ...SPORT_INPUTS.baseballBat, model: "s154" }),
    promises: [
      {
        name: "the selected s154 bat is 35.2 in long",
        read: { type: "extent", along: "y" },
        equals: CLUB_BUILD_MODELS.bat.s154.length,
        within: 1e-9,
      },
      {
        name: "the sweet spot lies the published striking place below the tip, inside the 5 to 6 in (Nathan, Smith and Russell 2026)",
        read: {
          type: "distance",
          from: { site: "face" },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: AutoMovieArchetypeBaseballBat.REFERENCE.sweet,
        within: 1e-9,
      },
    ],
  },
  "swung-handheld-microphone": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeMicrophone.part(
        {
          ...MICROPHONE_INPUTS.handheld,
        }), { seed: 1 }),
    promises: [
      {
        name: "the singing tip is one microphone length from the tail",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "head" },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
    ],
  },
};
