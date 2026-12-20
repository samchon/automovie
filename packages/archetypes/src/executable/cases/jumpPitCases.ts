import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The long jump's take-off board and the sand beyond it. */
export const jumpPitCases: Readonly<Record<string, IArchetypeCase>> = {
  "jump-pit-10-m": {
    create: () =>
      AutoMovieArchetypeJumpPit.create({ location: { file: "src/executable/cases/jumpPitCases.ts", line: 9, column: 7 },  ...SPORT_INPUTS.jumpPit, boardLength: 1.22,
          boardWidth: 0.2,
          gap: 2,
          reach: 10,
          width: 2.8, },
        11,
      ),
    promises: [
      {
        name: "the board's far edge is on the take-off line",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["board"], align: { z: "max" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the board is 0.20 m deep toward the run-up",
        read: { type: "extent", parts: ["board"], along: "z" },
        equals: 0.2,
        within: 1e-9,
      },
      {
        name: "the board is 1.22 m across the runway",
        read: { type: "extent", parts: ["board"], along: "x" },
        equals: 1.22,
        within: 1e-9,
      },
      {
        name: "the board's top is flush with the runway",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["board"], align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the sand's top is flush with the runway",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["sand"], align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the sand starts the gap beyond the line",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["sand"], align: { z: "min" } },
          along: "z",
        },
        equals: 2,
        within: 1e-9,
      },
      {
        name: "the sand ends at the pit's reach",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["sand"], align: { z: "max" } },
          along: "z",
        },
        equals: 10,
        within: 1e-9,
      },
      {
        name: "the sand is 2.8 m wide",
        read: { type: "extent", parts: ["sand"], along: "x" },
        equals: 2.8,
        within: 1e-9,
      },
      {
        name: "the sand is centred on the runway's line",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["sand"], align: { x: "center" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the board's surface is as wide as the board",
        read: { type: "size", site: "board", of: "width" },
        equals: 1.22,
        within: 1e-9,
      },
      {
        name: "the sand's surface is as long as the sand",
        read: { type: "size", site: "sand", of: "depth" },
        equals: 8,
        within: 1e-9,
      },
    ],
  },
};
