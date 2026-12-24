import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { liesOn } from "./internal/liesOn";
import { spanPromise } from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";

const { handTrowel, pruningShears, seedling, seedlingPlug, nurseryPot } =
  AutoMovieArchetypeGardenTool.REFERENCE;
const FILE = "src/executable/cases/gardenToolCases.ts";

type Changes = Partial<Record<AutoMovieArchetypeGardenTool.Dimension, number>>;

const trowel = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGardenTool.create({
    location: { file: FILE, line: 18, column: 3 },
    kind: "handTrowel",
    ...handTrowel,
    ...changes,
  });

const shears = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGardenTool.create({
    location: { file: FILE, line: 26, column: 3 },
    kind: "pruningShears",
    ...pruningShears,
    ...changes,
  });

const potted = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGardenTool.create({
    location: { file: FILE, line: 34, column: 3 },
    kind: "seedling",
    ...seedling,
    ...changes,
  });

const plug = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGardenTool.create({
    location: { file: FILE, line: 42, column: 3 },
    kind: "seedlingPlug",
    ...seedlingPlug,
    ...changes,
  });

const pot = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGardenTool.create({
    location: { file: FILE, line: 50, column: 3 },
    kind: "nurseryPot",
    ...nurseryPot,
    ...changes,
  });

const refuse = (create: () => IAutoMovieModelDeclaration): IArchetypeCase => ({
  create,
  refused: true,
});

/** What a gardener needs of the trowel, the shears, the seedling and its pot. */
export const gardenToolCases: Readonly<Record<string, IArchetypeCase>> = {
  "garden-tools-hand-trowel-rest": {
    create: () => trowel(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "bladeWidth", ["blade"]),
      facingPromise("grip", "y", 0),
      facingPromise("scoopBlade", "y", 0),
      {
        name: "the scoop lies beyond the handle and neck",
        read: {
          type: "distance",
          from: { site: "grip" },
          to: { site: "scoopBlade" },
          along: "z",
        },
        equals: {
          read: { type: "dimension", id: "handleLength" },
          times: 0.5,
          plus: {
            read: { type: "dimension", id: "neckLength" },
            plus: { read: { type: "dimension", id: "bladeLength" }, times: 0.5 },
          },
        },
      },
    ],
  },
  "garden-tools-hand-trowel-narrow-scoop": {
    create: () =>
      AutoMovieArchetypeGardenTool.create({
        location: { file: FILE, line: 91, column: 7 },
        kind: "handTrowel",
        ...handTrowel,
        bladeWidth: 0.05,
        neckDiameter: 0.014,
        form: {
          scoop: [
            { along: 0, size: 0.8 },
            { along: 0.5, size: 1 },
            { along: 0.85, size: 0.7 },
            { along: 1, size: 0.1 },
          ],
        },
        colors: { handle: "#2f6b3a" },
      }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "bladeWidth", ["blade"]),
      {
        name: "a thicker neck stays above the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["neck"], align: { y: "min" } },
          along: "y",
        },
        least: 0,
      },
      {
        name: "the neck is joined to the scoop",
        read: { type: "gap", from: ["neck"], to: ["blade"] },
        most: 0,
      },
      {
        name: "the neck is joined to the handle",
        read: { type: "gap", from: ["neck"], to: ["handle"] },
        most: 0,
      },
    ],
  },
  "garden-tools-hand-trowel-foreign-dimension": refuse(() =>
    trowel({ opening: pruningShears.opening }),
  ),
  "garden-tools-pruning-shears-rest": {
    create: () => shears(),
    promises: [
      RESTING_PROMISE,
      spanPromise("y", "handleThickness", ["lowerHandle"]),
      liesOn("upperBlade", "lowerBlade"),
      facingPromise("blade", "z", 0),
      facingPromise("lowerHandle", "x", 0),
      facingPromise("upperHandle", "x", 180),
      {
        name: "the closed grips stand apart",
        read: { type: "gap", from: ["lowerHandle"], to: ["upperHandle"] },
        least: 0.01,
      },
      {
        name: "a grip starts behind the blades' sweep",
        read: {
          type: "distance",
          from: { site: "pivot" },
          to: { parts: ["lowerHandle"], align: { z: "max" } },
          along: "z",
        },
        equals: {
          read: { type: "dimension", id: "gripLength" },
          plus: { read: { type: "dimension", id: "handleLength" }, times: -1 },
        },
      },
    ],
  },
  "garden-tools-pruning-shears-open": {
    create: () => shears(),
    state: { pivot: pruningShears.opening },
    promises: [
      travelPromise("pivot"),
      facingPromise("blade", "x", 90 - pruningShears.opening),
      facingPromise("lowerHandle", "x", 0),
      {
        name: "the turned blade does not touch the fixed grip",
        read: { type: "gap", from: ["upperBlade"], to: ["lowerHandle"] },
        least: 0.005,
      },
      {
        name: "the opened grips spread to a hand's reach",
        read: {
          type: "distance",
          from: { site: "upperHandle" },
          to: { site: "lowerHandle" },
        },
        least: 0.06,
        most: 0.1,
      },
    ],
  },
  "garden-tools-pruning-shears-close-grips": {
    create: () => shears({ handleSpread: 0.5 * pruningShears.handleWidth }),
    promises: [
      {
        name: "grips set as close as they may stand do not meet",
        read: { type: "gap", from: ["lowerHandle"], to: ["upperHandle"] },
        least: 1e-6,
      },
    ],
  },
  "garden-tools-pruning-shears-slim-grips": {
    create: () =>
      AutoMovieArchetypeGardenTool.create({
        location: { file: FILE, line: 198, column: 7 },
        kind: "pruningShears",
        ...pruningShears,
        handleLength: 0.16,
        gripLength: 0.11,
        handleSpread: 0.022,
        opening: 35,
        form: {
          grip: [
            { back: 1, size: 0.6, out: 1.3 },
            { back: 0.5, size: 0.8, out: 1.2 },
            { back: 0, size: 0.6, out: 1 },
          ],
          bolt: 0.6,
        },
        colors: { grip: "#2b4fc8" },
      }),
    state: { pivot: 35 },
    promises: [
      travelPromise("pivot"),
      {
        name: "the grips keep apart at their widest opening",
        read: { type: "gap", from: ["lowerHandle"], to: ["upperHandle"] },
        least: 0.02,
      },
      {
        name: "the turned blade keeps clear of the fixed grip",
        read: { type: "gap", from: ["upperBlade"], to: ["lowerHandle"] },
        least: 0.005,
      },
    ],
  },
  "garden-tools-pruning-shears-inward-grips": {
    create: () =>
      AutoMovieArchetypeGardenTool.create({
        location: { file: FILE, line: 232, column: 7 },
        kind: "pruningShears",
        ...pruningShears,
        form: {
          grip: [
            { back: 1, size: 1, out: 0.4 },
            { back: 0, size: 1, out: 1 },
          ],
        },
      }),
    refused: true,
  },
  "garden-tools-pruning-shears-foreign-dimension": refuse(() =>
    shears({ potWall: nurseryPot.potWall }),
  ),
  "garden-tools-pruning-shears-long-grip": refuse(() =>
    shears({ gripLength: 0.13 }),
  ),
  "garden-tools-pruning-shears-crossed-handles": refuse(() =>
    shears({ handleSpread: 0.005 }),
  ),
  "garden-tools-pruning-shears-thick-handle": refuse(() =>
    shears({ handleThickness: 0.034 }),
  ),
  "garden-tools-pruning-shears-thick-blade": refuse(() =>
    shears({ bladeThickness: 0.005 }),
  ),
  "garden-tools-seedling-rest": {
    create: () => potted(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "potTopDiameter", ["rim"]),
      spanPromise("y", "potHeight", ["floor", "pot", "rim"]),
      liesOn("rootball", "floor"),
      liesOn("stem", "rootball"),
      {
        name: "the soil reaches the foot of the rim band",
        read: {
          type: "distance",
          from: { site: "rootball" },
          to: { parts: ["rim"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the hand closes below the rim",
        read: {
          type: "distance",
          from: { site: "pot" },
          to: { parts: ["rim"], align: { y: "min" } },
          along: "y",
        },
        equals: {
          read: { type: "size", site: "pot", of: "length" },
          times: 0.5,
        },
      },
    ],
  },
  "garden-tools-seedling-foreign-dimension": refuse(() =>
    potted({ rootHeight: seedlingPlug.rootHeight }),
  ),
  "garden-tools-seedling-thick-pot": refuse(() => potted({ potWall: 0.04 })),
  "garden-tools-seedling-plug-rest": {
    create: () => plug(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "rootTopDiameter", ["rootball"]),
      spanPromise("y", "rootHeight", ["rootball"]),
      liesOn("stem", "rootball"),
      facingPromise("rootball", "y", 0),
      {
        name: "the fingers take the stem below its leaves",
        read: {
          type: "distance",
          from: { site: "stem" },
          to: { parts: ["leaf-0-0"], align: { y: "min" } },
          along: "y",
        },
        least: {
          read: { type: "size", site: "stem", of: "length" },
          times: 0.5,
        },
      },
    ],
  },
  "garden-tools-seedling-plug-tomato": {
    create: () =>
      AutoMovieArchetypeGardenTool.create({
        location: { file: FILE, line: 330, column: 7 },
        kind: "seedlingPlug",
        ...seedlingPlug,
        stemHeight: 0.16,
        form: {
          whorls: [
            { up: 0.5, size: 0.8, count: 2, turn: 0 },
            { up: 0.7, size: 1, count: 3, turn: 40 },
            { up: 0.9, size: 0.6, count: 5, turn: 10 },
          ],
          hold: 0.4,
        },
      }),
    promises: [
      RESTING_PROMISE,
      ...["leaf-0-1", "leaf-1-2", "leaf-2-4"].map((leaf) => ({
        name: `${leaf} grows from the stem`,
        read: { type: "gap", from: [leaf], to: ["stem"] } as const,
        most: 0,
      })),
      {
        name: "a lower whorl starts at its share of the stem",
        read: {
          type: "distance",
          from: { site: "rootball" },
          to: { parts: ["leaf-0-0"], align: { y: "min" } },
          along: "y",
        },
        equals: 0.08,
        within: 0.001,
      },
    ],
  },
  "garden-tools-seedling-plug-bare-stem": {
    create: () =>
      AutoMovieArchetypeGardenTool.create({
        location: { file: FILE, line: 365, column: 7 },
        kind: "seedlingPlug",
        ...seedlingPlug,
        form: { whorls: [] },
      }),
    promises: [
      {
        name: "a plant without leaves ends at its stem's top",
        read: { type: "extent", along: "y" },
        equals: seedlingPlug.rootHeight + seedlingPlug.stemHeight,
        within: 1e-9,
      },
    ],
  },
  "garden-tools-seedling-plug-foreign-dimension": refuse(() =>
    plug({ potHeight: nurseryPot.potHeight }),
  ),
  "garden-tools-seedling-plug-undercut": refuse(() =>
    plug({ rootTopDiameter: 0.05 }),
  ),
  "garden-tools-nursery-pot-rest": {
    create: () => pot(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "potTopDiameter", ["rim"]),
      {
        name: "the empty pot takes a root ball down to its floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "potInside" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "potWall" } },
      },
      {
        name: "the room reaches the rim",
        read: { type: "size", site: "potInside", of: "height" },
        equals: {
          read: { type: "dimension", id: "potHeight" },
          plus: { read: { type: "dimension", id: "potWall" }, times: -1 },
        },
      },
    ],
  },
  "garden-tools-nursery-pot-narrow-band": {
    create: () =>
      AutoMovieArchetypeGardenTool.create({
        location: { file: FILE, line: 415, column: 7 },
        kind: "nurseryPot",
        ...nurseryPot,
        form: { rim: 0.95 },
        colors: { pot: "#a5512f" },
      }),
    promises: [
      {
        name: "the rim band is as low as its author says",
        read: { type: "extent", along: "y", parts: ["rim"] },
        equals: 0.05 * nurseryPot.potHeight,
        within: 1e-9,
      },
    ],
  },
  "garden-tools-nursery-pot-foreign-dimension": refuse(() =>
    pot({ stemHeight: seedling.stemHeight }),
  ),
  "garden-tools-nursery-pot-narrow-top": refuse(() =>
    pot({ potTopDiameter: 0.06 }),
  ),
  "garden-tools-nursery-pot-flat": refuse(() => pot({ potHeight: 0.0016 })),
};
