import { AutoMovieArchetypePillow } from "../../models/props/household/AutoMovieArchetypePillow";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const FILE = "src/executable/cases/pillowCases.ts";

const pillow = (
  kind: AutoMovieArchetypePillow.Kind,
  changes: Partial<Record<AutoMovieArchetypePillow.Dimension, number>> = {},
) =>
  AutoMovieArchetypePillow.create({ location: { file: FILE, line: 12, column: 3 }, kind, ...AutoMovieArchetypePillow.REFERENCE[kind], ...changes }, 1);

const rest = (kind: AutoMovieArchetypePillow.Kind): IArchetypeCase => ({
  create: () => pillow(kind),
  promises: [
    RESTING_PROMISE,
    spanPromise("x", "width"),
    spanPromise("y", "thickness"),
    spanPromise("z", "length"),
    {
      name: "the pillow weighs its declared mass",
      read: { type: "mass" },
      equals: { read: { type: "dimension", id: "mass" } },
      within: 1e-9,
    },
    {
      name: "the resting face lies at the top of the swelling",
      read: { type: "distance", from: { at: {} }, to: { site: "restFace" }, along: "y" },
      equals: { read: { type: "dimension", id: "thickness" } },
      within: 1e-9,
    },
    {
      name: "the hugged face looks down",
      read: { type: "angle", from: { site: "centerHug", axis: "y" }, to: "y" },
      equals: 180,
      within: 1e-6,
    },
    {
      name: "the two corner grips stand a width apart",
      read: {
        type: "distance",
        from: { site: "rightCornerGrip" },
        to: { site: "leftCornerGrip" },
        along: "x",
      },
      equals: { read: { type: "dimension", id: "width" } },
      within: 1e-9,
    },
  ],
});

/** What a sleeper and a sofa idler need of a pillow. */
export const pillowCases: Readonly<Record<string, IArchetypeCase>> = {
  "pillow-bed-rest": rest("bed"),
  "pillow-throw-cushion-rest": rest("throwCushion"),
  "pillow-bed-seam-too-tall": {
    create: () => pillow("bed", { seam: 0.1 }),
    refused: true,
  },
  "pillow-throw-cushion-negative-width": {
    create: () => pillow("throwCushion", { width: -0.1 }),
    refused: true,
  },
};
