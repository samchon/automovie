import { AutoMovieArchetypeBlanket } from "../../models/props/household/AutoMovieArchetypeBlanket";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";

const FILE = "src/executable/cases/blanketCases.ts";
const REFERENCE = AutoMovieArchetypeBlanket.REFERENCE;

const blanket = (
  kind: AutoMovieArchetypeBlanket.Kind,
  changes: Partial<Record<AutoMovieArchetypeBlanket.Dimension, number>> = {},
) =>
  AutoMovieArchetypeBlanket.create({
    location: { file: FILE, line: 14, column: 3 },
    kind,
    ...REFERENCE[kind],
    ...changes,
  });

const rest = (kind: AutoMovieArchetypeBlanket.Kind): IArchetypeCase => ({
  create: () => blanket(kind),
  promises: [
    RESTING_PROMISE,
    spanPromise("x", "width"),
    spanPromise("y", "thickness"),
    spanPromise("z", "length"),
    {
      name: "the blanket weighs its areal mass over its whole area",
      read: { type: "mass" },
      equals:
        REFERENCE[kind].arealMass *
        REFERENCE[kind].width *
        REFERENCE[kind].length,
      within: 1e-9,
    },
    {
      name: "the top edge lies a length from the bottom edge",
      read: {
        type: "distance",
        from: { site: "topEdgeCenter" },
        to: { site: "bottomEdge" },
        along: "z",
      },
      equals: { read: { type: "dimension", id: "length" } },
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
    },
    {
      name: "the drape lies on the top of the textile",
      read: {
        type: "distance",
        from: { at: {} },
        to: { site: "centerDrape" },
        along: "y",
      },
      equals: { read: { type: "dimension", id: "thickness" } },
    },
    facingPromise("centerDrape", "y", 0),
    facingPromise("topEdgeCenter", "y", 0),
  ],
});

const refused = (create: IArchetypeCase["create"]): IArchetypeCase => ({
  create,
  refused: true,
});

/** What sleep and lounging need of a blanket. */
export const blanketCases: Readonly<Record<string, IArchetypeCase>> = {
  "blanket-throw-rest": rest("throw"),
  "blanket-duvet-rest": rest("duvet"),
  "blanket-quilt-rest": rest("quilt"),
  ...Object.fromEntries(
    [0.3, 1.1].map((fold): [string, IArchetypeCase] => [
      `blanket-duvet-folded-${fold}`,
      {
        create: () => blanket("duvet", { fold }),
        promises: [
          facingPromise("foldCenter", "y", 0),
          {
            name: "the fold lies its distance from the top edge",
            read: {
              type: "distance",
              from: { site: "topEdgeCenter" },
              to: { site: "foldCenter" },
              along: "z",
            },
            equals: { read: { type: "dimension", id: "fold" } },
          },
        ],
      },
    ]),
  ),
  "blanket-throw-with-square-edges": {
    create: () =>
      AutoMovieArchetypeBlanket.create({
        location: { file: FILE, line: 14, column: 3 },
        kind: "throw",
        width: 0.9,
        length: 1.2,
        thickness: 0.01,
        arealMass: 0.3,
        build: { edge: 0.8, shoulder: { height: 0.95, inset: 0.1 }, flat: 0.3 },
      }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "thickness"),
      {
        name: "a pinch closes on the author's upright edge",
        read: { type: "size", site: "topEdgeCenter", of: "aperture" },
        equals: 0.8 * 0.01,
        within: 1e-9,
      },
    ],
  },
  "blanket-duvet-folded-past-its-end": refused(() =>
    blanket("duvet", { fold: 2.3 }),
  ),
  "blanket-throw-too-narrow": refused(() => blanket("throw", { width: 0.07 })),
  "blanket-throw-too-short": refused(() => blanket("throw", { length: 0.09 })),
  "blanket-duvet-negative-length": refused(() =>
    blanket("duvet", { length: -0.1 }),
  ),
};
