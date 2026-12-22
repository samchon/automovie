import { AutoMovieArchetypeBlanket } from "../../models/props/household/AutoMovieArchetypeBlanket";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const FILE = "src/executable/cases/blanketCases.ts";

const blanket = (
  kind: AutoMovieArchetypeBlanket.Kind,
  changes: Partial<Record<AutoMovieArchetypeBlanket.Dimension, number>> = {},
) =>
  AutoMovieArchetypeBlanket.create({ location: { file: FILE, line: 12, column: 3 }, kind, ...AutoMovieArchetypeBlanket.REFERENCE[kind], ...changes }, 1);

const rest = (kind: AutoMovieArchetypeBlanket.Kind): IArchetypeCase => ({
  create: () => blanket(kind),
  promises: [
    RESTING_PROMISE,
    spanPromise("x", "width"),
    spanPromise("y", "thickness"),
    spanPromise("z", "length"),
    {
      name: "the top edge lies a length from the bottom edge",
      read: {
        type: "distance",
        from: { site: "topEdgeCenter" },
        to: { site: "bottomEdge" },
        along: "z",
      },
      equals: { read: { type: "dimension", id: "length" } },
      within: 1e-9,
    },
    {
      name: "the left and right top corners lie a width apart",
      read: {
        type: "distance",
        from: { site: "topEdgeRight" },
        to: { site: "topEdgeLeft" },
        along: "x",
      },
      equals: { read: { type: "dimension", id: "width" } },
      within: 1e-9,
    },
    {
      name: "the drape middle lies at the top of the textile",
      read: { type: "distance", from: { at: {} }, to: { site: "centerDrape" }, along: "y" },
      equals: { read: { type: "dimension", id: "thickness" } },
      within: 1e-9,
    },
  ],
});

/** What sleep and lounging need of a blanket. */
export const blanketCases: Readonly<Record<string, IArchetypeCase>> = {
  "blanket-throw-rest": rest("throw"),
  "blanket-duvet-rest": rest("duvet"),
  "blanket-quilt-rest": rest("quilt"),
  "blanket-throw-too-thick": {
    create: () => blanket("throw", { thickness: 0.8 }),
    refused: true,
  },
  "blanket-duvet-negative-length": {
    create: () => blanket("duvet", { length: -0.1 }),
    refused: true,
  },
};
