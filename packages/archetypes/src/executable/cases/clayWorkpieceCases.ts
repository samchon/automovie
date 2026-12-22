import { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const REF = AutoMovieArchetypeClayWorkpiece.REFERENCE;
const FILE = "src/executable/cases/clayWorkpieceCases.ts";

/** What a potter's hands need of the clay. */
export const clayWorkpieceCases: Readonly<Record<string, IArchetypeCase>> = {
  "clay-workpiece-mound-rest": {
    create: () => AutoMovieArchetypeClayWorkpiece.create({ location: { file: FILE, line: 12, column: 19 }, kind: "mound", ...REF.mound }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "baseDiameter", ["lump"]),
      {
        name: "the hands meet the shoulder across its width",
        read: { type: "distance", from: { site: "outerWallRight" }, to: { site: "outerWallLeft" }, along: "x" },
        equals: { read: { type: "dimension", id: "shoulderDiameter" } },
      },
      {
        name: "the top stands its height above the wheel",
        read: { type: "distance", from: { site: "baseMount" }, to: { site: "rimTop" }, along: "y" },
        equals: { read: { type: "dimension", id: "height" } },
      },
    ],
  },
  "clay-workpiece-mound-wider-shoulder": {
    create: () => AutoMovieArchetypeClayWorkpiece.create({ location: { file: FILE, line: 29, column: 19 }, kind: "mound", ...REF.mound, shoulderDiameter: 0.2 }),
    refused: true,
  },
  "clay-workpiece-vessel-rest": {
    create: () => AutoMovieArchetypeClayWorkpiece.create({ location: { file: FILE, line: 33, column: 19 }, kind: "vessel", ...REF.vessel }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "rimDiameter", ["wall"]),
      {
        name: "the inner fingers press the wall its thickness inside",
        read: { type: "distance", from: { at: {} }, to: { site: "innerRim" }, along: "x" },
        equals: {
          read: { type: "dimension", id: "rimDiameter" },
          times: 0.5,
          plus: { read: { type: "dimension", id: "wallThickness" }, times: -1 },
        },
      },
      {
        name: "the inner face looks back to the axis",
        read: { type: "angle", from: { site: "innerRim", axis: "y" }, to: "x" },
        equals: 180,
        within: 1e-6,
      },
    ],
  },
  "clay-workpiece-vessel-solid-walls": {
    create: () => AutoMovieArchetypeClayWorkpiece.create({ location: { file: FILE, line: 55, column: 19 }, kind: "vessel", ...REF.vessel, wallThickness: 0.06 }),
    refused: true,
  },
};
