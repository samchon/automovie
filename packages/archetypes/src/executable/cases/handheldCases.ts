import { TABLETOP_INPUTS } from "./internal/TABLETOP_INPUTS";
import { LONG_TOOL_INPUTS } from "./internal/LONG_TOOL_INPUTS";
import { OWN_LONG_TOOL_INPUTS } from "./internal/OWN_LONG_TOOL_INPUTS";
import { AutoMovieArchetypeChessBoard } from "../../models/props/equipment/AutoMovieArchetypeChessBoard";
import { AutoMovieArchetypeDie } from "../../models/props/equipment/AutoMovieArchetypeDie";
import { AutoMovieArchetypePlayingCard } from "../../models/props/equipment/AutoMovieArchetypePlayingCard";
import { AutoMovieArchetypeRadio } from "../../models/props/instrument/AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote } from "../../models/props/instrument/AutoMovieArchetypeRemote";
import { AutoMovieArchetypeShovel } from "../../models/props/tool/AutoMovieArchetypeShovel";
import { faultyCases } from "./internal/faultyCases";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** The model's lowest point is on the surface it is placed on. */
const RESTING: IArchetypePromise = {
  name: "the model rests at height zero",
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: null, align: { y: "min" } },
    along: "y",
  },
  equals: 0,
  within: 1e-9,
};

/** The model spans a stated size along one axis. */
function spans(
  name: string,
  along: "x" | "y" | "z",
  size: number,
): IArchetypePromise {
  return {
    name,
    read: { type: "extent", along },
    equals: size,
    within: 1e-9,
  };
}

/** A named point stands at a stated place along one axis. */
function stands(
  name: string,
  site: string,
  along: "x" | "y" | "z",
  at: number,
): IArchetypePromise {
  return {
    name,
    read: { type: "distance", from: { at: {} }, to: { site }, along },
    equals: at,
    within: 1e-9,
  };
}

/** A shovel of an author's own sizes throughout. */
function ownShovel(change: Partial<AutoMovieArchetypeShovel.IParams>) {
  return AutoMovieArchetypeShovel.create({ ...OWN_LONG_TOOL_INPUTS.shovel, ...change });
}

/** A bridge card of an author's size. */
function ownCard(change: Partial<AutoMovieArchetypePlayingCard.IParams>) {
  return AutoMovieArchetypePlayingCard.create({
    location: { file: "src/executable/cases/handheldCases.ts", line: 57, column: 10 },
    width: 0.057,
    length: 0.089,
    thickness: 0.00032,
    mass: 0.0017,
    suit: "spades",
    ...change,
  });
}

/** A large die of an author's size. */
function ownDie(change: Partial<AutoMovieArchetypeDie.IParams>) {
  return AutoMovieArchetypeDie.create({
    location: { file: "src/executable/cases/handheldCases.ts", line: 57, column: 10 },
    mass: 0.019,
    fixed: { side: 0.025 },
    ...change,
  });
}

/** A second board: smaller squares, a wider border and a thicker plate. */
function ownBoard(change: Partial<AutoMovieArchetypeChessBoard.IParams>) {
  return AutoMovieArchetypeChessBoard.create({
    location: { file: "src/executable/cases/handheldCases.ts", line: 67, column: 10 },
    square: 0.05,
    border: 0.03,
    thickness: 0.02,
    mass: 1.6,
    ...change,
  });
}

/** The facts that make each handheld or tabletop object right. */
export const handheldCases: Readonly<Record<string, IArchetypeCase>> = {
  "handheld-die": {
    create: () => AutoMovieArchetypeDie.create({ location: { file: "src/executable/cases/handheldCases.ts", line: 55, column: 19 }, mass: 0.005 }),
    promises: [
      RESTING,
      spans("the die is 16 mm wide", "x", 0.016),
      spans("the die is 16 mm high", "y", 0.016),
      spans("the die is 16 mm deep", "z", 0.016),
      stands("another die stacks on its upper face", "top", "y", 0.016),
    ],
  },
  "handheld-die-of-an-own-size": {
    create: () => ownDie({}),
    promises: [
      RESTING,
      spans("the author's die is 25 mm wide", "x", 0.025),
      spans("the author's die is 25 mm high", "y", 0.025),
      spans("the author's die is 25 mm deep", "z", 0.025),
    ],
  },
  ...faultyCases(ownDie, {
    "handheld-die-with-pips-over-the-edge-faulty": [
      { fixed: { side: 0.025, pip: 0.006, pipSpacing: 0.01 } },
      "The pips lie on the flat of a face.",
    ],
    "handheld-die-with-merged-pips-faulty": [
      { fixed: { side: 0.025, pip: 0.006, pipSpacing: 0.005 } },
      "Neighbouring pips stand apart.",
    ],
  }),
  "handheld-playing-card": {
    create: () => AutoMovieArchetypePlayingCard.create({ location: { file: "src/executable/cases/handheldCases.ts", line: 67, column: 19 }, ...TABLETOP_INPUTS.card }),
    promises: [
      RESTING,
      spans("the card is 63.5 mm wide", "x", 0.0635),
      spans("the card is 88.9 mm long", "z", 0.0889),
      // The facade states the card 0.0003 m thick.
      spans("the card is 0.3 mm thick", "y", 0.0003),
      stands("another card stacks one thickness up", "top", "y", 0.0003),
    ],
  },
  "handheld-playing-card-of-an-own-size": {
    create: () => ownCard({}),
    promises: [
      RESTING,
      spans("the bridge card is 57 mm wide", "x", 0.057),
      spans("the bridge card is 89 mm long", "z", 0.089),
      spans("the bridge card is 0.32 mm thick", "y", 0.00032),
      stands("another card stacks one thickness up", "top", "y", 0.00032),
    ],
  },
  ...faultyCases(ownCard, {
    "handheld-playing-card-without-width-faulty": [
      { width: 0 },
      "Value outside The object has a width.",
    ],
  }),
  "handheld-chess-board": {
    create: () => AutoMovieArchetypeChessBoard.create({ location: { file: "src/executable/cases/handheldCases.ts", line: 78, column: 19 }, ...TABLETOP_INPUTS.board }),
    promises: [
      RESTING,
      // The facade states a 0.48 m square board, its playing surface 0.015 m up.
      spans("the board is 48 cm wide", "x", 0.48),
      spans("the board is 48 cm deep", "z", 0.48),
      stands("e4 is half a square to White's right of the centre, toward -X", "e4", "x", -0.0275),
      stands("e4 is half a square on the white side", "e4", "z", -0.0275),
      stands("a piece stands on the playing surface", "e4", "y", 0.015),
      stands("a1 is three and a half squares to White's left, toward +X", "a1", "x", 0.1925),
    ],
  },
  "handheld-chess-board-of-an-own-size": {
    create: () => ownBoard({}),
    promises: [
      RESTING,
      spans("eight squares and two borders are 46 cm wide", "x", 0.46),
      spans("eight squares and two borders are 46 cm deep", "z", 0.46),
      stands("e4 is half a square to White's right of the centre, toward -X", "e4", "x", -0.025),
      stands("a piece stands on the playing surface", "e4", "y", 0.02),
      stands("a1 is three and a half squares to White's left, toward +X", "a1", "x", 0.175),
    ],
  },
  "handheld-chess-board-of-garden-squares": {
    create: () => ownBoard({ square: 0.3 }),
    promises: [
      RESTING,
      spans("eight squares and two borders are 2.46 m wide", "x", 2.46),
      stands("a1 is three and a half squares to White's left, toward +X", "a1", "x", 1.05),
    ],
  },
  ...faultyCases(ownBoard, {
    "handheld-chess-board-without-squares-faulty": [
      { square: 0 },
      "Value outside The squares have a size.",
    ],
    "handheld-chess-board-without-a-border-faulty": [
      { border: 0 },
      "Value outside Measured border of this specimen.",
    ],
  }),
  "handheld-radio": {
    create: () => AutoMovieArchetypeRadio.create({ location: { file: "src/executable/cases/handheldCases.ts", line: 91, column: 19 },  model: "nimh1400" }),
    promises: [
      RESTING,
      spans("the NiMH radio is 42 mm deep", "z", 0.042),
      {
        name: "the antenna and the knobs stand over the recorded height of the case",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["antenna", "channelKnob", "volumeKnob"], align: { y: "min" } },
          along: "y",
        },
        equals: 0.1277,
        within: 1e-9,
      },
    ],
  },
  "handheld-radio-light-battery": {
    create: () => AutoMovieArchetypeRadio.create({ location: { file: "src/executable/cases/handheldCases.ts", line: 98, column: 19 },  model: "liIon1600" }),
    promises: [spans("the 1600 mAh radio is 39 mm deep", "z", 0.039)],
  },
  "handheld-remote": {
    create: () => AutoMovieArchetypeRemote.create({ location: { file: "src/executable/cases/handheldCases.ts", line: 102, column: 19 },  model: "siri" }),
    promises: [
      RESTING,
      spans("the Siri remote is 13.6 cm high", "y", 0.136),
      {
        name: "the button is three quarters of the way up, as the facade states",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "button" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" }, times: 0.75 },
        within: 1e-9,
      },
    ],
  },
  "handheld-shovel": {
    create: () => AutoMovieArchetypeShovel.create(LONG_TOOL_INPUTS.shovel, 1),
    promises: [
      RESTING,
      stands("the blade's cutting edge is at the origin", "face", "y", 0),
      {
        name: "the shovel is as long as its length",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the blade stands on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["head"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the yoke rises from the shaft's end",
        read: {
          type: "distance",
          from: { parts: ["shaft"], align: { y: "max" } },
          to: { parts: ["yoke"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the yoke meets the grip bar's underside",
        read: {
          type: "distance",
          from: { parts: ["yoke"], align: { y: "max" } },
          to: { parts: ["grip"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the hand holds the D grip across its bar",
        read: { type: "size", site: "grip", of: "length" },
        equals: { read: { type: "extent", along: "x", parts: ["grip"] } },
        within: 1e-9,
      },
      {
        name: "the hand closes round the shaft's diameter on the bar",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: { read: { type: "dimension", id: "shaftDiameter" } },
        within: 1e-9,
      },
    ],
  },
  "handheld-shovel-of-its-author": {
    create: () => ownShovel({}),
    promises: [
      RESTING,
      spans("the shovel is as long as stated", "y", 1.4),
      stands("a foot presses the tread over the blade", "step", "y", 0.35),
      {
        name: "the blade is as high as stated",
        read: { type: "extent", along: "y", parts: ["head"] },
        equals: 0.35,
        within: 1e-9,
      },
      {
        name: "the blade's sides stand before its middle",
        read: { type: "extent", along: "z", parts: ["head"] },
        least: { read: { type: "dimension", id: "dish" } },
      },
      {
        name: "fingers pass under the bar",
        read: {
          type: "distance",
          from: { parts: ["shaft"], align: { y: "max" } },
          to: { parts: ["grip"], align: { y: "min" } },
          along: "y",
        },
        equals: 0.09,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(ownShovel, {
    "handheld-shovel-without-a-shaft-faulty": [
      { gripHeight: 1.06 },
      "Blade and D grip leave a shaft of the length.",
    ],
    "handheld-shovel-with-a-bar-in-its-yoke-faulty": [
      { crossbar: 0.07 },
      "A hand's bar spans the yoke.",
    ],
  }),
  "handheld-shovel-negative-shaft-faulty": {
    create: () => AutoMovieArchetypeShovel.create({ ...LONG_TOOL_INPUTS.shovel, shaftDiameter: -0.03 }),
    faults: "Value outside Measure this implement in metres.",
  },
};
