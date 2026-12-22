import { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const FILE = "src/executable/cases/floorCushionCases.ts";
const REFERENCE = AutoMovieArchetypeFloorCushion.REFERENCE;

const zabuton = (
  changes: Partial<Record<AutoMovieArchetypeFloorCushion.Dimension, number>> = {},
) =>
  AutoMovieArchetypeFloorCushion.create({ location: { file: FILE, line: 12, column: 3 }, kind: "zabuton", ...REFERENCE.zabuton, ...changes }, 1);

const pouf = (
  changes: Partial<Record<AutoMovieArchetypeFloorCushion.Dimension, number>> = {},
) =>
  AutoMovieArchetypeFloorCushion.create({ location: { file: FILE, line: 17, column: 3 }, kind: "pouf", ...REFERENCE.pouf, ...changes }, 1);

const beanBag = (
  changes: Partial<Record<AutoMovieArchetypeFloorCushion.Dimension, number>> = {},
) =>
  AutoMovieArchetypeFloorCushion.create({ location: { file: FILE, line: 22, column: 3 }, kind: "beanBag", ...REFERENCE.beanBag, ...changes }, 1);

const weighed = {
  name: "the cushion weighs its declared mass",
  read: { type: "mass" },
  equals: { read: { type: "dimension", id: "mass" } },
  within: 1e-9,
} as const;

/** What floor sitting and carrying need of a floor cushion. */
export const floorCushionCases: Readonly<Record<string, IArchetypeCase>> = {
  "floor-cushion-zabuton-rest": {
    create: () => zabuton(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "thickness"),
      spanPromise("z", "length"),
      weighed,
      {
        name: "the seat lies at the top of the cushion",
        read: { type: "distance", from: { at: {} }, to: { site: "seat" }, along: "y" },
        equals: { read: { type: "dimension", id: "thickness" } },
        within: 1e-9,
      },
    ],
  },
  "floor-cushion-pouf-rest": {
    create: () => pouf(),
    promises: [
      RESTING_PROMISE,
      spanPromise("y", "height"),
      spanPromise("x", "diameter"),
      weighed,
      {
        name: "the seat lies at the top of the pouf",
        read: { type: "distance", from: { at: {} }, to: { site: "seat" }, along: "y" },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
    ],
  },
  "floor-cushion-bean-bag-rest": {
    create: () => beanBag(),
    promises: [
      RESTING_PROMISE,
      weighed,
      {
        name: "the seat lies at the authored height",
        read: { type: "distance", from: { at: {} }, to: { site: "seat" }, along: "y" },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the bolster stands behind the seat",
        read: { type: "distance", from: { site: "backBolster" }, to: { site: "seat" }, along: "z" },
        least: 0,
      },
      {
        name: "the bolster faces the sitter's way",
        read: { type: "angle", from: { site: "backBolster", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "floor-cushion-zabuton-seam-too-tall": {
    create: () => zabuton({ seam: 0.05 }),
    refused: true,
  },
  "floor-cushion-pouf-rims-too-round": {
    create: () => pouf({ edgeRadius: 0.2 }),
    refused: true,
  },
  "floor-cushion-bean-bag-deep-bolster": {
    create: () => beanBag({ bolsterDepth: 0.8 }),
    refused: true,
  },
  "floor-cushion-pouf-zabuton-dimension": {
    create: () => pouf({ seam: 0.01 }),
    refused: true,
  },
};
