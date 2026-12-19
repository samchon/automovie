import { AutoMovieArchetypeChessBoard } from "../../models/props/equipment/AutoMovieArchetypeChessBoard";
import { AutoMovieArchetypeDie } from "../../models/props/equipment/AutoMovieArchetypeDie";
import { AutoMovieArchetypePlayingCard } from "../../models/props/equipment/AutoMovieArchetypePlayingCard";
import { AutoMovieArchetypeRadio } from "../../models/props/instrument/AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote } from "../../models/props/instrument/AutoMovieArchetypeRemote";
import { AutoMovieArchetypeShovel } from "../../models/props/tool/AutoMovieArchetypeShovel";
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

/** The facts that make each handheld or tabletop object right. */
export const handheldCases: Readonly<Record<string, IArchetypeCase>> = {
  "handheld-die": {
    create: () => ({ success: true, value: AutoMovieArchetypeDie.create() }),
    promises: [
      RESTING,
      spans("the die is 16 mm wide", "x", 0.016),
      spans("the die is 16 mm high", "y", 0.016),
      spans("the die is 16 mm deep", "z", 0.016),
      stands("another die stacks on its upper face", "top", "y", 0.016),
    ],
  },
  "handheld-playing-card": {
    create: () => ({
      success: true,
      value: AutoMovieArchetypePlayingCard.create(),
    }),
    promises: [
      RESTING,
      spans("the card is 63.5 mm wide", "x", 0.0635),
      spans("the card is 88.9 mm long", "z", 0.0889),
      {
        name: "another card stacks on its upper face; its thickness is a construction estimate no source states",
        read: { type: "distance", from: { at: {} }, to: { site: "top" }, along: "y" },
        equals: { read: { type: "extent", along: "y" } },
        within: 1e-9,
      },
    ],
  },
  "handheld-chess-board": {
    create: () => ({
      success: true,
      value: AutoMovieArchetypeChessBoard.create(),
    }),
    promises: [
      RESTING,
      {
        name: "the board holds eight of FIDE's 5.5 cm squares across inside its border; the border is a construction estimate no source states",
        read: { type: "extent", along: "x" },
        least: 8 * 0.055,
      },
      {
        name: "the board is as deep as it is wide",
        read: { type: "extent", along: "z" },
        equals: { read: { type: "extent", along: "x" } },
        within: 1e-9,
      },
      stands("e4 is half a square right of the centre", "e4", "x", 0.0275),
      stands("e4 is half a square on the white side", "e4", "z", -0.0275),
      {
        name: "a piece stands on the playing surface, the board's top; the board's thickness is a construction estimate no source states",
        read: {
          type: "distance",
          from: { parts: null, align: { y: "max" } },
          to: { site: "e4" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      stands("a1 is three and a half squares to the left", "a1", "x", -0.1925),
    ],
  },
  "handheld-radio": {
    create: () => AutoMovieArchetypeRadio.create(),
    promises: [
      RESTING,
      spans("the default NiMH radio is 42 mm deep", "z", 0.042),
    ],
  },
  "handheld-radio-light-battery": {
    create: () => AutoMovieArchetypeRadio.create({ model: "liIon1600" }),
    promises: [spans("the 1600 mAh radio is 39 mm deep", "z", 0.039)],
  },
  "handheld-remote": {
    create: () => AutoMovieArchetypeRemote.create(),
    promises: [
      RESTING,
      spans("the default remote is 13.9 cm high", "y", 0.139),
      {
        name: "the button is on the upper half, under the thumb of the hand holding the lower case; its exact station is a construction estimate no source states",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "button" },
          along: "y",
        },
        least: { read: { type: "dimension", id: "height" }, times: 0.5 },
        most: { read: { type: "dimension", id: "height" } },
      },
    ],
  },
  "handheld-shovel": {
    create: () => AutoMovieArchetypeShovel.create(),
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
  "handheld-shovel-negative-shaft-refused": {
    create: () => AutoMovieArchetypeShovel.create({ shaftDiameter: -0.03 }),
    refused: true,
  },
};
