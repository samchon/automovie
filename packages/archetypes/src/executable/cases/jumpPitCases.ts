import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { partReaches } from "./internal/partReaches";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";

/** The long jump's take-off board and the sand beyond it. */
export const jumpPitCases: Readonly<Record<string, IArchetypeCase>> = {
  "jump-pit-10-m": {
    create: () =>
      AutoMovieArchetypeJumpPit.create({ location: { file: "src/executable/cases/jumpPitCases.ts", line: 9, column: 7 },  ...SPORT_INPUTS.jumpPit, kind: "longJump", boardLength: 1.22,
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
  "jump-pit-triple": {
    create: () =>
      AutoMovieArchetypeJumpPit.create(
        {
          location: { file: "src/executable/cases/jumpPitCases.ts", line: 130, column: 33 },
          ...SPORT_INPUTS.jumpPit,
          kind: "tripleJump",
          reach: 24,
        },
        3,
      ),
    promises: [
      partReaches("sand", "z", "min", 13),
      partReaches("sand", "z", "max", 24),
      partReaches("board", "y", "min", -0.1),
      MASS_PROMISE,
    ],
  },
  "jump-pit-school": {
    create: () =>
      AutoMovieArchetypeJumpPit.create({
        location: { file: "src/executable/cases/jumpPitCases.ts", line: 149, column: 33 },
        boardLength: 1,
        boardWidth: 0.3,
        boardDepth: 0.05,
        gap: 0.5,
        reach: 6,
        width: 2,
        sandDepth: 0.4,
        mass: 7000,
      }),
    promises: [
      spanPromise("x", "boardLength", ["board"]),
      spanPromise("z", "boardWidth", ["board"]),
      spanPromise("y", "boardDepth", ["board"]),
      spanPromise("x", "width", ["sand"]),
      spanPromise("y", "sandDepth", ["sand"]),
      partReaches("sand", "z", "min", 0.5),
      partReaches("sand", "z", "max", 6),
      MASS_PROMISE,
    ],
  },
  ...faultyCases(
    (changes: Partial<AutoMovieArchetypeJumpPit.IParams>) =>
      AutoMovieArchetypeJumpPit.create(
        {
          location: { file: "src/executable/cases/jumpPitCases.ts", line: 178, column: 33 },
          ...SPORT_INPUTS.jumpPit,
          kind: "longJump",
          ...changes,
        },
        3,
      ),
    {
      "jump-pit-short": [{ reach: 9 }, "World Athletics TR30.4"],
      "jump-pit-triple-short": [{ kind: "tripleJump", reach: 20 }, "World Athletics TR31.3"],
      "jump-pit-deep-board": [{ boardDepth: 0.2 }, "board depth"],
      "jump-pit-of-its-author-without-a-board": [{ kind: undefined }, "The board lies across the runway."],
    },
  ),
};
