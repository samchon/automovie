import { AutoMovieArchetypePillow } from "../../models/props/household/AutoMovieArchetypePillow";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";

const FILE = "src/executable/cases/pillowCases.ts";
const REFERENCE = AutoMovieArchetypePillow.REFERENCE;

type Changes = Partial<Record<AutoMovieArchetypePillow.Dimension, number>> & {
  name?: string;
  color?: string;
  build?: Partial<AutoMovieArchetypePillow.IBuild>;
};

const pillow = (
  kind: AutoMovieArchetypePillow.Kind,
  changes: Changes = {},
) =>
  AutoMovieArchetypePillow.create({
    location: { file: FILE, line: 15, column: 3 },
    kind,
    ...REFERENCE[kind],
    ...changes,
  });

const rest = (
  kind: AutoMovieArchetypePillow.Kind,
  changes: Changes = {},
): IArchetypeCase => ({
  create: () => pillow(kind, changes),
  promises: [
    RESTING_PROMISE,
    MASS_PROMISE,
    spanPromise("x", "width"),
    spanPromise("y", "thickness"),
    spanPromise("z", "length"),
    {
      name: "the head rests on the top of the stuffed middle",
      read: {
        type: "distance",
        from: { at: {} },
        to: { site: "restFace" },
        along: "y",
      },
      equals: { read: { type: "dimension", id: "thickness" } },
    },
    facingPromise("restFace", "y", 0),
    facingPromise("centerHug", "y", 180),
    {
      name: "the corner grips lie just inside the two corners",
      read: {
        type: "distance",
        from: { site: "rightCornerGrip" },
        to: { site: "leftCornerGrip" },
        along: "x",
      },
      least: { read: { type: "dimension", id: "width" }, times: 0.9 },
      most: { read: { type: "dimension", id: "width" } },
    },
    {
      name: "the corner grips lie at the seam's height",
      read: {
        type: "distance",
        from: { at: {} },
        to: { site: "leftCornerGrip" },
        along: "y",
      },
      equals: { read: { type: "dimension", id: "thickness" }, times: 0.5 },
    },
    {
      name: "a corner is thicker than its seam",
      read: { type: "size", site: "leftCornerGrip", of: "aperture" },
      least: { read: { type: "dimension", id: "seam" } },
    },
    {
      name: "a corner is thin enough to pinch",
      read: { type: "size", site: "leftCornerGrip", of: "aperture" },
      most: { read: { type: "dimension", id: "thickness" }, times: 0.25 },
    },
    {
      name: "both corners are as thick",
      read: { type: "size", site: "rightCornerGrip", of: "aperture" },
      equals: {
        read: { type: "size", site: "leftCornerGrip", of: "aperture" },
      },
    },
  ],
});

/** What a sleeper and a sofa idler need of a pillow. */
export const pillowCases: Readonly<Record<string, IArchetypeCase>> = {
  "pillow-bed-rest": rest("bed"),
  "pillow-throw-cushion-rest": rest("throwCushion"),
  // Its kind alone gives every size.
  "pillow-throw-cushion-by-kind": {
    ...rest("throwCushion"),
    create: () =>
      AutoMovieArchetypePillow.create({
        location: { file: FILE, line: 124, column: 7 },
        kind: "throwCushion",
      }),
  },
  // A long pillow with flatter faces and a lumbar cushion, an author's own.
  "pillow-long-bed-rest": rest("bed", {
    width: 0.9,
    length: 0.5,
    thickness: 0.18,
    seam: 0.015,
    mass: 1.6,
    build: {
      swelling: {
        rows: [
          { at: 0, rise: 1 },
          { at: 0.6, rise: 0.9 },
          { at: 0.9, rise: 0.4 },
          { at: 1, rise: 0 },
        ],
        side: 0,
      },
      corner: 0.47,
    },
  }),
  "pillow-lumbar-rest": rest("throwCushion", {
    name: "lumbar cushion",
    color: "#355e3b",
    width: 0.5,
    length: 0.3,
    thickness: 0.12,
    seam: 0.008,
    mass: 0.4,
  }),
  "pillow-bed-seam-too-tall": {
    create: () => pillow("bed", { seam: 0.15 }),
    faults: true,
  },
  "pillow-throw-cushion-negative-width": {
    create: () => pillow("throwCushion", { width: -0.1 }),
    faults: true,
  },
};
