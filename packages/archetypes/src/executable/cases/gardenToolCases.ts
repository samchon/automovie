import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import * as LegacyGardenTool from "../../internal/models/props/tool/AutoMovieArchetypeGardenTool";
import { AutoMovieArchetypeGardenTool } from "../../templates/props/tool/AutoMovieArchetypeGardenTool";
import type { IArchetypeCase } from "./IArchetypeCase";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { faultyCases } from "./internal/faultyCases";
import { liesOn } from "./internal/liesOn";
import { spanPromise } from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";

const { handTrowel, pruningShears, seedling, seedlingPlug, nurseryPot } =
  LegacyGardenTool.AutoMovieArchetypeGardenTool.REFERENCE;
type Changes = Partial<Record<LegacyGardenTool.AutoMovieArchetypeGardenTool.Dimension, number>>;

const trowel = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  LegacyGardenTool.AutoMovieArchetypeGardenTool.create({
    kind: "handTrowel",
    ...handTrowel,
    ...changes,
  });

const shears = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  LegacyGardenTool.AutoMovieArchetypeGardenTool.create({
    kind: "pruningShears",
    ...pruningShears,
    ...changes,
  });

const potted = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  LegacyGardenTool.AutoMovieArchetypeGardenTool.create({
    kind: "seedling",
    ...seedling,
    ...changes,
  });

const plug = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  LegacyGardenTool.AutoMovieArchetypeGardenTool.create({
    kind: "seedlingPlug",
    ...seedlingPlug,
    ...changes,
  });

const pot = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  LegacyGardenTool.AutoMovieArchetypeGardenTool.create({
    kind: "nurseryPot",
    ...nurseryPot,
    ...changes,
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
      AutoMovieArchetypeGardenTool.part({
        kind: "handTrowel",
        ...handTrowel,
        kg: handTrowel.mass,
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
  "garden-tools-hand-trowel-foreign-dimension": {
    create: () => trowel({ opening: pruningShears.opening }),
    faults: OTHER_KIND_REASON,
  },
  "garden-tools-pruning-shears-rest": {
    create: () => shears(),
    promises: [
      RESTING_PROMISE,
      spanPromise("y", "handleThickness", ["lowerGrip"]),
      liesOn("upperBlade", "lowerBlade"),
      facingPromise("blade", "z", 0),
      facingPromise("lowerGrip", "x", 0),
      facingPromise("upperGrip", "x", 180),
      {
        name: "the closed grips stand apart",
        read: { type: "gap", from: ["lowerGrip"], to: ["upperGrip"] },
        least: 0.01,
      },
      {
        name: "a grip starts behind the blades' sweep",
        read: {
          type: "distance",
          from: { site: "pivot" },
          to: { parts: ["lowerGrip"], align: { z: "max" } },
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
      facingPromise("lowerGrip", "x", 0),
      {
        name: "the turned blade does not touch the fixed grip",
        read: { type: "gap", from: ["upperBlade"], to: ["lowerGrip"] },
        least: 0.005,
      },
      {
        name: "the opened grips spread to a hand's reach",
        read: {
          type: "distance",
          from: { site: "upperGrip" },
          to: { site: "lowerGrip" },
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
        read: { type: "gap", from: ["lowerGrip"], to: ["upperGrip"] },
        least: 1e-6,
      },
    ],
  },
  "garden-tools-pruning-shears-slim-grips": {
    create: () =>
      AutoMovieArchetypeGardenTool.part({
        kind: "pruningShears",
        ...pruningShears,
        kg: pruningShears.mass,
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
        read: { type: "gap", from: ["lowerGrip"], to: ["upperGrip"] },
        least: 0.02,
      },
      {
        name: "the turned blade keeps clear of the fixed grip",
        read: { type: "gap", from: ["upperBlade"], to: ["lowerGrip"] },
        least: 0.005,
      },
    ],
  },
  "garden-tools-pruning-shears-inward-grips": {
    create: () =>
      AutoMovieArchetypeGardenTool.part({
        kind: "pruningShears",
        ...pruningShears,
        kg: pruningShears.mass,
        form: {
          grip: [
            { back: 1, size: 1, out: 0.4 },
            { back: 0, size: 1, out: 1 },
          ],
        },
      }),
    faults: " into upperGrip",
  },
  ...faultyCases(shears, {
    "garden-tools-pruning-shears-foreign-dimension": [{ potWall: nurseryPot.potWall }, OTHER_KIND_REASON],
    "garden-tools-pruning-shears-long-grip": [{ gripLength: 0.15 }, "The grip leaves a tang behind the pivot."],
    "garden-tools-pruning-shears-crossed-handles": [{ handleSpread: 0.005 }, " into upperGrip"],
    "garden-tools-pruning-shears-thick-handle": [
      { handleThickness: 0.034 }, "The grip is wide enough for its cut corners.",
    ],
    "garden-tools-pruning-shears-thick-blade": [{ bladeThickness: 0.005 }, "nut reaches"],
  }),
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
  ...faultyCases(potted, {
    "garden-tools-seedling-foreign-dimension": [{ rootHeight: seedlingPlug.rootHeight }, OTHER_KIND_REASON],
    "garden-tools-seedling-thick-pot": [{ potWall: 0.04 }, "The pot's walls leave room inside its bottom."],
  }),
  "garden-tools-seedling-with-its-leaves-in-the-soil": {
    create: () => AutoMovieArchetypeGardenTool.part({
      kind: "seedling", ...seedling, kg: seedling.mass, stemHeight: 0.03, form: { leafRise: -1.2 },
    }),
    faults: " into rootball",
  },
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
      AutoMovieArchetypeGardenTool.part({
        kind: "seedlingPlug",
        ...seedlingPlug,
        kg: seedlingPlug.mass,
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
      AutoMovieArchetypeGardenTool.part({
        kind: "seedlingPlug",
        ...seedlingPlug,
        kg: seedlingPlug.mass,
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
  "garden-tools-seedling-plug-foreign-dimension": {
    create: () => plug({ potHeight: nurseryPot.potHeight }),
    faults: OTHER_KIND_REASON,
  },
  "garden-tools-seedling-plug-undercut": {
    create: () => plug({ rootTopDiameter: 0.05 }),
    promises: [RESTING_PROMISE],
  },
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
      AutoMovieArchetypeGardenTool.part({
        kind: "nurseryPot",
        ...nurseryPot,
        kg: nurseryPot.mass,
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
  ...faultyCases(pot, {
    "garden-tools-nursery-pot-foreign-dimension": [{ stemHeight: seedling.stemHeight }, OTHER_KIND_REASON],
    "garden-tools-nursery-pot-flat": [{ potHeight: 0.0016 }, "The pot's wall rises above its floor."],
  }),
  "garden-tools-nursery-pot-narrow-top": {
    create: () => pot({ potTopDiameter: 0.06 }),
    promises: [RESTING_PROMISE, spanPromise("x", "potTopDiameter", ["rim"])],
  },
};
