import { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";

type Changes = Partial<
  Record<AutoMovieArchetypeFloorCushion.Dimension, number>
>;

const FILE = "src/executable/cases/floorCushionCases.ts";
const REFERENCE = AutoMovieArchetypeFloorCushion.REFERENCE;

const zabuton = (changes: Changes = {}) =>
  AutoMovieArchetypeFloorCushion.create({
    location: { file: FILE, line: 17, column: 3 },
    kind: "zabuton",
    ...REFERENCE.zabuton,
    ...changes,
  });

const pouf = (changes: Changes = {}) =>
  AutoMovieArchetypeFloorCushion.create({
    location: { file: FILE, line: 25, column: 3 },
    kind: "pouf",
    ...REFERENCE.pouf,
    ...changes,
  });

const beanBag = (changes: Changes = {}) =>
  AutoMovieArchetypeFloorCushion.create({
    location: { file: FILE, line: 33, column: 3 },
    kind: "beanBag",
    ...REFERENCE.beanBag,
    ...changes,
  });

const refused = (create: IArchetypeCase["create"]): IArchetypeCase => ({
  create,
  refused: true,
});

/** The sitter sits at a stated height above the floor. */
const seatAt = (dimension: "thickness" | "height"): IArchetypePromise => ({
  name: `the seat lies at the ${dimension}`,
  read: {
    type: "distance",
    from: { at: {} },
    to: { site: "seat" },
    along: "y",
  },
  equals: { read: { type: "dimension", id: dimension } },
});

/** A whole hand holds the carry handle and passes behind it. */
const handle: readonly IArchetypePromise[] = [
  {
    name: "the carry handle stands out by its reach",
    read: {
      type: "distance",
      from: { parts: ["body"], align: { x: "max" } },
      to: { parts: ["handle"], align: { x: "max" } },
      along: "x",
    },
    equals: { read: { type: "dimension", id: "handleReach" } },
  },
  {
    name: "fingers pass behind the carry handle",
    read: {
      type: "distance",
      from: { parts: ["body"], align: { x: "max" } },
      to: { site: "edgeGrip" },
      along: "x",
    },
    least: {
      read: { type: "dimension", id: "handleThickness" },
      times: 0.5,
      plus: 0.035,
    },
  },
  {
    name: "a hand's breadth of the carry handle is free",
    read: { type: "size", site: "edgeGrip", of: "length" },
    least: 0.1,
  },
  {
    name: "the ends of the carry handle reach into the side",
    read: {
      type: "distance",
      from: { parts: ["body"], align: { x: "max" } },
      to: { parts: ["handle"], align: { x: "min" } },
      along: "x",
    },
    most: 0,
  },
];

/** What floor sitting and carrying need of a floor cushion. */
export const floorCushionCases: Readonly<Record<string, IArchetypeCase>> = {
  "floor-cushion-zabuton-rest": {
    create: () => zabuton(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "thickness"),
      spanPromise("z", "length"),
      seatAt("thickness"),
      facingPromise("seat", "y", 0),
      {
        name: "the edge is thicker than its seam",
        read: { type: "size", site: "edgeGrip", of: "aperture" },
        least: { read: { type: "dimension", id: "seam" } },
      },
      {
        name: "the edge is thin enough to pinch",
        read: { type: "size", site: "edgeGrip", of: "aperture" },
        most: { read: { type: "dimension", id: "thickness" }, times: 0.5 },
      },
    ],
  },
  "floor-cushion-pouf-rest": {
    create: () => pouf(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "height", ["body"]),
      spanPromise("x", "diameter", ["body"]),
      seatAt("height"),
      ...handle,
    ],
  },
  "floor-cushion-bean-bag-rest": {
    create: () => beanBag(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "height", ["body"]),
      spanPromise("x", "diameter", ["body"]),
      seatAt("height"),
      ...handle,
      {
        name: "the back rises above the seat",
        read: {
          type: "distance",
          from: { site: "seat" },
          to: { site: "backBolster" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "bolsterHeight" },
          times: 0.25,
        },
        within: 1e-6,
      },
      {
        name: "the back stands behind the seat's depth",
        read: {
          type: "distance",
          from: { site: "backBolster" },
          to: { site: "seat" },
          along: "z",
        },
        least: { read: { type: "size", site: "seat", of: "depth" } },
      },
      {
        name: "the back leans away from the sitter",
        read: {
          type: "angle",
          from: { site: "backBolster", axis: "y" },
          to: "z",
        },
        least: 5,
        most: 35,
      },
      {
        // The contact lies on one of the bolster's faces beside its middle, which
        // looks up to half a face to the side.
        name: "the back's width lies across the sitter",
        read: {
          type: "angle",
          from: { site: "backBolster", axis: "x" },
          to: "x",
        },
        equals: 0,
        within: 4,
      },
    ],
  },
  "floor-cushion-zabuton-larger": {
    create: () =>
      zabuton({ width: 0.7, length: 0.75, thickness: 0.12, seam: 0.02 }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "thickness"),
      spanPromise("z", "length"),
      seatAt("thickness"),
    ],
  },
  "floor-cushion-pouf-smaller": {
    create: () =>
      pouf({ diameter: 0.42, height: 0.45, edgeRadius: 0.06, handleReach: 0.07 }),
    promises: [
      RESTING_PROMISE,
      spanPromise("y", "height", ["body"]),
      spanPromise("x", "diameter", ["body"]),
      seatAt("height"),
      ...handle,
    ],
  },
  "floor-cushion-bean-bag-larger": {
    create: () =>
      beanBag({ diameter: 1.1, height: 0.38, bolsterHeight: 0.6, mass: 8 }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "height", ["body"]),
      spanPromise("x", "diameter", ["body"]),
      seatAt("height"),
      ...handle,
    ],
  },
  "floor-cushion-half-empty-bean-bag": {
    create: () =>
      AutoMovieArchetypeFloorCushion.create({
        location: { file: FILE, line: 216, column: 7 },
        kind: "beanBag",
        ...REFERENCE.beanBag,
        height: 0.22,
        bolsterHeight: 0.3,
        mass: 3,
        slump: [{ up: 0, out: 0.95 }, { up: 0.3, out: 1 }, { up: 0.75, out: 0.8 }, { up: 1, out: 0.5 }],
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "height", ["body"]),
      spanPromise("x", "diameter", ["body"]),
      seatAt("height"),
      {
        name: "the seat is as wide as the stated top",
        read: { type: "size", site: "seat", of: "width" },
        equals: { read: { type: "dimension", id: "diameter" }, times: 0.5 },
      },
    ],
  },
  "floor-cushion-zabuton-seam-too-tall": refused(() =>
    zabuton({ seam: 0.09 }),
  ),
  "floor-cushion-pouf-rims-too-round": refused(() =>
    pouf({ edgeRadius: 0.2 }),
  ),
  "floor-cushion-pouf-long-handle": refused(() => pouf({ handleSpan: 0.4 })),
  "floor-cushion-pouf-tight-handle": refused(() =>
    pouf({ handleReach: 0.03 }),
  ),
  "floor-cushion-bean-bag-deep-bolster": refused(() =>
    beanBag({ bolsterDepth: 0.8 }),
  ),
  "floor-cushion-bean-bag-tall-bolster": refused(() =>
    beanBag({ bolsterHeight: 0.7 }),
  ),
  "floor-cushion-pouf-zabuton-dimension": refused(() => pouf({ seam: 0.01 })),
};
