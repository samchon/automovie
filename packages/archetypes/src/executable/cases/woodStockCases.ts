import { AutoMovieArchetypeWoodStock } from "../../models/props/tool/AutoMovieArchetypeWoodStock";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { faultyCases } from "./internal/faultyCases";

const REFERENCE = AutoMovieArchetypeWoodStock.REFERENCE;

const board = (
  changes: Partial<
    Record<AutoMovieArchetypeWoodStock.BoardDimension, number>
  > = {},
) =>
  AutoMovieArchetypeWoodStock.create({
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
    kind: "sawhorse",
    ...REFERENCE.sawhorse,
    ...changes,
  });

/** An author's long square timber: authored sizes. */
const OWN_BOARD: Partial<
  Record<AutoMovieArchetypeWoodStock.BoardDimension, number>
> = { length: 2.4, width: 0.09, thickness: 0.09, cut: 0.6, hold: 1.1, mass: 9.5 };

/** An author's low, wide trestle, every lesser size stated: authored sizes. */
const OWN_SAWHORSE: Partial<
  Record<AutoMovieArchetypeWoodStock.SawhorseDimension, number>
> = {
  height: 0.45,
  length: 1.1,
  width: 0.14,
  beamDepth: 0.09,
  spread: 0.4,
  legDiameter: 0.05,
  legSpan: 0.7,
  rungRise: 0.12,
  rungDiameter: 0.025,
  mass: 9,
};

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
  "wood-stock-own-beam": {
    create: () => board(OWN_BOARD),
    promises: [
      MASS_PROMISE,
      {
        name: "the holding hand's place lies its distance in",
        read: {
          type: "distance",
          from: { site: "grip" },
          to: { site: "measureEnd" },
          along: "x",
        },
        equals: 1.1,
      },
      {
        name: "hands may take the edge anywhere along the piece that is kept",
        read: { type: "size", site: "edge", of: "length" },
        equals: OWN_BOARD.length! - OWN_BOARD.cut!,
        within: 1e-9,
      },
      {
        name: "what is cut off is as long as the line lies in",
        read: { type: "extent", parts: ["offcut"], along: "x" },
        equals: { read: { type: "dimension", id: "cut" } },
        within: 1e-9,
      },
      {
        name: "the two pieces meet on the line",
        read: { type: "gap", from: ["board"], to: ["offcut"] },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "wood-stock-board-held-by-its-offcut": {
    create: () => board({ hold: REFERENCE.board.cut / 2 }),
    promises: [
      {
        name: "the hand lies on the piece that is cut off",
        read: {
          type: "distance",
          from: { site: "grip" },
          to: { parts: ["offcut"] },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "wood-stock-board-without-places": {
    create: () => {
      const { length, width, thickness, mass } = REFERENCE.board;
      return AutoMovieArchetypeWoodStock.create({
        kind: "board",
        length,
        width,
        thickness,
        mass,
      });
    },
    promises: [MASS_PROMISE, facingPromise("measureEnd", "x", 0)],
  },
  ...faultyCases(board, {
    "wood-stock-board-cut-beyond": [
      { cut: 1.3 },
      "The line lies on the board.",
    ],
    "wood-stock-board-held-beyond": [
      { hold: 1.3 },
      "The hand holds the board itself.",
    ],
  }),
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
  "wood-stock-own-sawhorse": {
    create: () => sawhorse(OWN_SAWHORSE),
    promises: [
      MASS_PROMISE,
      {
        name: "the pairs of legs stand the author's span apart",
        read: {
          type: "distance",
          from: { parts: ["leg-right-front"] },
          to: { parts: ["leg-left-front"] },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "legSpan" } },
        within: 1e-6,
      },
      {
        name: "each rung ties its pair above the feet",
        each: "rung-",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["$"] },
          along: "y",
        },
        least: 0.09,
        most: 0.12,
      },
    ],
  },
  ...faultyCases(sawhorse, {
    "wood-stock-sawhorse-narrow": [
      { spread: 0.08 },
      "The legs lean out from under the beam.",
    ],
    "wood-stock-sawhorse-legs-past-the-beam": [
      { legSpan: 0.8 },
      "leg-left-front",
    ],
    "wood-stock-sawhorse-rung-in-the-beam": [{ rungRise: 0.63 }, "rung-left"],
    "wood-stock-sawhorse-legs-thicker-than-the-beam": [
      { legDiameter: 0.1 },
      "leg-left-front",
    ],
  }),
};
