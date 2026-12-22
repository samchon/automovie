import { AutoMovieArchetypeWoodStock } from "../../models/props/tool/AutoMovieArchetypeWoodStock";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { facingPromise } from "./internal/facingPromise";

const FILE = "src/executable/cases/woodStockCases.ts";
const REFERENCE = AutoMovieArchetypeWoodStock.REFERENCE;

const board = (
  changes: Partial<
    Record<AutoMovieArchetypeWoodStock.BoardDimension, number>
  > = {},
) =>
  AutoMovieArchetypeWoodStock.create({
    location: { file: FILE, line: 14, column: 3 },
    kind: "board",
    ...REFERENCE.board,
    ...changes,
  });

const sawhorse = (
  changes: Partial<
    Record<AutoMovieArchetypeWoodStock.SawhorseDimension, number>
  > = {},
) =>
  AutoMovieArchetypeWoodStock.create({
    location: { file: FILE, line: 26, column: 3 },
    kind: "sawhorse",
    ...REFERENCE.sawhorse,
    ...changes,
  });

/** What a carpenter needs of the board and the sawhorse. */
export const woodStockCases: Readonly<Record<string, IArchetypeCase>> = {
  "wood-stock-board": {
    create: () => board(),
    promises: [
      MASS_PROMISE,
      facingPromise("measureEnd", "x", 0),
      facingPromise("cutLine", "y", 0),
      {
        name: "the line lies its distance in from the measured end",
        read: {
          type: "distance",
          from: { site: "cutLine" },
          to: { site: "measureEnd" },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "cut" } },
      },
      {
        name: "the line runs square across the board",
        read: {
          type: "angle",
          from: { site: "cutLine", axis: "x" },
          to: "x",
        },
        equals: 90,
        within: 1e-6,
      },
    ],
  },
  "wood-stock-board-cut-beyond": {
    create: () => board({ cut: 1.3 }),
    refused: "The line lies on the board.",
  },
  "wood-stock-sawhorse": {
    create: () => sawhorse(),
    promises: [
      MASS_PROMISE,
      {
        name: "the beam's top stands at its height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
      },
      {
        name: "each leg reaches the floor",
        each: "leg-",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["$"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "wood-stock-sawhorse-narrow": {
    create: () => sawhorse({ spread: 0.08 }),
    refused: "The legs lean out from under the beam.",
  },
};
