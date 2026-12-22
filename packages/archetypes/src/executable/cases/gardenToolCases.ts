import { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const REF = AutoMovieArchetypeGardenTool.REFERENCE;
const FILE = "src/executable/cases/gardenToolCases.ts";

/** What a gardener needs of the trowel, the shears and the seedling. */
export const gardenToolCases: Readonly<Record<string, IArchetypeCase>> = {
  "garden-tools-hand-trowel-rest": {
    create: () => AutoMovieArchetypeGardenTool.create({ location: { file: FILE, line: 12, column: 19 }, kind: "handTrowel", ...REF.handTrowel }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "bladeWidth", ["blade"]),
      {
        name: "the palm side of the grip faces up",
        read: { type: "angle", from: { site: "grip", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the scoop holds soil from above",
        read: { type: "angle", from: { site: "scoopBlade", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the scoop lies beyond the handle and neck",
        read: { type: "distance", from: { site: "grip" }, to: { site: "scoopBlade" }, along: "z" },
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
  "garden-tools-hand-trowel-foreign-dimension": {
    create: () => AutoMovieArchetypeGardenTool.create({ location: { file: FILE, line: 43, column: 19 }, kind: "handTrowel", ...REF.handTrowel, ...REF.seedling }),
    refused: true,
  },
  "garden-tools-pruning-shears-rest": {
    create: () => AutoMovieArchetypeGardenTool.create({ location: { file: FILE, line: 47, column: 19 }, kind: "pruningShears", ...REF.pruningShears }),
    promises: [
      RESTING_PROMISE,
      {
        name: "the closed handles stand their spread to both sides",
        read: { type: "distance", from: { site: "upperHandle" }, to: { site: "lowerHandle" }, along: "x" },
        equals: { read: { type: "dimension", id: "handleSpread" }, times: 2 },
      },
      {
        name: "the blade tip points forward",
        read: { type: "angle", from: { site: "blade", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "garden-tools-pruning-shears-open": {
    create: () => AutoMovieArchetypeGardenTool.create({ location: { file: FILE, line: 64, column: 19 }, kind: "pruningShears", ...REF.pruningShears }),
    state: { pivot: REF.pruningShears.opening },
    promises: [
      {
        name: "the hinge reaches its opening",
        read: { type: "travel", joint: "pivot" },
        equals: { read: { type: "dimension", id: "opening" } },
      },
      {
        name: "the turning blade swings away from the fixed one",
        read: { type: "angle", from: { site: "blade", axis: "y" }, to: "x" },
        equals: 90 - REF.pruningShears.opening,
        within: 1e-6,
      },
      {
        name: "the fixed handle does not move",
        read: { type: "angle", from: { site: "lowerHandle", axis: "y" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "garden-tools-pruning-shears-long-grip": {
    create: () => AutoMovieArchetypeGardenTool.create({ location: { file: FILE, line: 87, column: 19 }, kind: "pruningShears", ...REF.pruningShears, gripLength: 0.2 }),
    refused: true,
  },
  "garden-tools-pruning-shears-crossed-handles": {
    create: () => AutoMovieArchetypeGardenTool.create({ location: { file: FILE, line: 91, column: 19 }, kind: "pruningShears", ...REF.pruningShears, handleSpread: 0.005 }),
    refused: true,
  },
  "garden-tools-seedling-rest": {
    create: () => AutoMovieArchetypeGardenTool.create({ location: { file: FILE, line: 95, column: 19 }, kind: "seedling", ...REF.seedling }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "potTopDiameter", ["pot"]),
      {
        name: "the rootball fills the pot to its brim",
        read: { type: "distance", from: { at: {} }, to: { site: "rootball" }, along: "y" },
        equals: { read: { type: "dimension", id: "potHeight" } },
      },
      {
        name: "the stem is grasped halfway up",
        read: { type: "distance", from: { site: "rootball" }, to: { site: "stem" }, along: "y" },
        equals: { read: { type: "dimension", id: "stemHeight" }, times: 0.5 },
      },
    ],
  },
  "garden-tools-seedling-thick-pot": {
    create: () => AutoMovieArchetypeGardenTool.create({ location: { file: FILE, line: 112, column: 19 }, kind: "seedling", ...REF.seedling, potWall: 0.04 }),
    refused: true,
  },
};
