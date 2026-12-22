import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeHurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The men's 110 m sprint hurdle: 1.067 m high, 1.2 m wide. */
const SPRINT: AutoMovieArchetypeHurdle.IParams = {
  ...SPORT_INPUTS.hurdle,
  location: { file: "src/executable/cases/hurdleCases.ts", line: 8, column: 3 },
  kind: "men110",
  height: 1.067,
  width: 1.2,
};

/** The track hurdles, which stand across a lane. */
export const hurdleCases: Readonly<Record<string, IArchetypeCase>> = {
  "hurdle-men-110-m": {
    create: () => AutoMovieArchetypeHurdle.create(SPRINT, 5),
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
    ],
  },
  "hurdle-underweight": {
    create: () => AutoMovieArchetypeHurdle.create({ ...SPRINT, mass: 9 }, 5),
    refused: "Value outside World Athletics TR22 hurdle minimum mass",
  },
  "hurdle-height-off-the-race": {
    create: () => AutoMovieArchetypeHurdle.create({ ...SPORT_INPUTS.hurdle, location: { file: "src/executable/cases/hurdleCases.ts", line: 145, column: 77 }, kind: "men110", height: 1.0 }),
    refused: "1.067 m, with a 3 mm tolerance above and below",
  },
};
