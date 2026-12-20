import { LONG_TOOL_INPUTS } from "./internal/LONG_TOOL_INPUTS";
import { MICROPHONE_INPUTS } from "./internal/MICROPHONE_INPUTS";
import { TOOL_INPUTS } from "./internal/TOOL_INPUTS";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { AutoMovieArchetypeBroom } from "../../models/props/tool/AutoMovieArchetypeBroom";
import { AutoMovieArchetypeHammer } from "../../models/props/tool/AutoMovieArchetypeHammer";
import { AutoMovieArchetypeShuttlecock } from "../../models/sport/ball/AutoMovieArchetypeShuttlecock";
import { AutoMovieArchetypeBaseballBat } from "../../models/sport/equipment/AutoMovieArchetypeBaseballBat";
import { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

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

/** The facts that make each swung or hand-held implement right. */
export const swungCases: Readonly<Record<string, IArchetypeCase>> = {
  "swung-broom": {
    create: () => AutoMovieArchetypeBroom.create(LONG_TOOL_INPUTS.broom, 1),
    promises: [
      ...upright("length"),
      {
        name: "the head is the broom's widest part; its width is a construction estimate no source states",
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
        read: { type: "size", site: "shaft", of: "length" },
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
  "swung-hammer": {
    create: () => AutoMovieArchetypeHammer.create({ location: { file: "src/executable/cases/swungCases.ts", line: 86, column: 19 },  ...TOOL_INPUTS.hammer }, 1),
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
    create: () => AutoMovieArchetypeRacket.create({ location: { file: "src/executable/cases/swungCases.ts", line: 127, column: 19 },  kind: "tennis", ...SPORT_INPUTS.tennis }, 7),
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
    ],
  },
  "swung-shuttlecock": {
    create: () => AutoMovieArchetypeShuttlecock.create({ location: { file: "src/executable/cases/swungCases.ts", line: 150, column: 19 },  ...SPORT_INPUTS.shuttlecock }, 7),
    promises: [
      {
        name: "the racket meets the nose at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "strike" },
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
    create: () => AutoMovieArchetypeBaseballBat.create({ location: { file: "src/executable/cases/swungCases.ts", line: 180, column: 19 },  ...SPORT_INPUTS.baseballBat, model: "s154" }),
    promises: [
      {
        name: "the selected s154 bat is 35.2 in long",
        read: { type: "extent", along: "y" },
        equals: 35.2 * 0.0254,
        within: 1e-9,
      },
      {
        name: "the sweet spot lies the published striking place below the tip, inside the 5 to 6 in (Nathan, Smith and Russell 2026)",
        read: {
          type: "distance",
          from: { site: "strike" },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: AutoMovieArchetypeClub.SWEET,
        within: 1e-9,
      },
    ],
  },
  "swung-handheld-microphone": {
    create: () =>
      AutoMovieArchetypeMicrophone.create(
        {
          location: {
            file: "src/executable/cases/swungCases.ts",
            line: 207,
            column: 7,
          },
          ...MICROPHONE_INPUTS.handheld,
        },
        1,
      ),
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
