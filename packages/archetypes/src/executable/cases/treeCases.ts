import { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import type { IArchetypeCase } from "./IArchetypeCase";
import { refusalCases } from "./internal/refusalCases";

/** Breast height, where a trunk's diameter is taken: 4.5 ft, in metres. */
const BREAST_HEIGHT: number = 4.5 * 0.3048;

/** A tree on the ground with its trunk's face offered at breast height. */
function treeOf(kind: AutoMovieArchetypeTree.IParams["kind"]): IArchetypeCase {
  return {
    create: () => AutoMovieArchetypeTree.create({ kind, location: { file: "src/executable/cases/treeCases.ts", line: 10, column: 19 } }, 0),
    promises: [
      {
        name: "the tree stands on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["trunk"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the trunk is offered at breast height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "trunk" },
          along: "y",
        },
        equals: BREAST_HEIGHT,
        within: 1e-9,
      },
      {
        name: "the trunk's face is offered toward +Z",
        read: { type: "angle", from: { site: "trunk", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  };
}

/** A young birch of its author's sizes and masses, with a change over them. */
const birch = (changes: {
  crownBase?: number;
  dryStem?: number;
  source?: AutoMovieArchetypeTree.Source;
}) =>
  AutoMovieArchetypeTree.create({
    location: { file: "src/executable/cases/treeCases.ts", line: 50, column: 3 },
    kind: "whiteOak",
    source: changes.source ?? "specimen",
    height: 9,
    dbh: 0.12,
    crownBase: changes.crownBase ?? 0.2,
    moisture: 0.8,
    species: {
      name: "silver birch",
      dryMass: 40,
      dryStem: changes.dryStem ?? 30,
    },
    form: {
      wood: { width: 0.5 },
      leaf: { length: 0.05, width: 0.04 },
      colors: { bark: "#e8e4dc", leaf: "#86a34b" },
    },
  });

/** An oak with one branch, its seat this far out. */
const seated = (changes: { seatOut?: number; branchHeight?: number }) =>
  AutoMovieArchetypeTree.create(
    {
      location: { file: "src/executable/cases/treeCases.ts", line: 73, column: 5 },
      kind: "whiteOak",
      branches: 1,
      branchHeight: changes.branchHeight ?? 2,
      branchGap: 0.75,
      branchLength: 2,
      branchDiameter: 0.14,
      divergence: 137.5,
      seatOut: changes.seatOut ?? 0.45,
      rupture: 57e6,
    },
    0,
  );

/** The oak and the fir, an own tree, and a branch count that is not a count. */
export const treeCases: Readonly<Record<string, IArchetypeCase>> = {
  "tree-of-own-species": {
    create: () => birch({}),
    promises: [
      {
        name: "it is as high as its author says",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["crown"], align: { y: "max" } },
          along: "y",
        },
        equals: 9,
        within: 1e-9,
      },
      {
        name: "it weighs its dry mass and its water",
        read: { type: "mass" },
        equals: 72,
        within: 1e-9,
      },
      {
        name: "the trunk ends at the crown's base",
        read: { type: "extent", parts: ["trunk"], along: "y" },
        equals: 1.8,
        within: 1e-9,
      },
    ],
  },
  ...refusalCases(birch, {
    "tree-trunk-heavier-than-tree": [
      { dryStem: 41 },
      "The trunk is part of the tree's mass.",
    ],
    "tree-crown-over-top": [
      { crownBase: 1.2 },
      "The crown begins between the ground and the tree's top.",
    ],
  }),
  "tree-published-in-own-size": {
    create: () => birch({ source: "published" }),
    refused: true,
  },
  ...refusalCases(seated, {
    "tree-seat-beyond-branch": [
      { seatOut: 2.1 },
      "A person sits on the branch, not beyond its end.",
    ],
    "tree-branch-in-ground": [
      { branchHeight: 0.05 },
      "The lowest branch clears the ground.",
    ],
  }),
  "tree-white-oak": treeOf("whiteOak"),
  "tree-douglas-fir": treeOf("douglasFir"),
  "tree-half-a-branch": {
    create: () =>
      AutoMovieArchetypeTree.create({
        location: { file: "src/executable/cases/treeCases.ts", line: 50, column: 7 },
        kind: "whiteOak",
        branches: 0.5,
        branchHeight: 2,
        branchGap: 0.75,
        branchLength: 2,
        branchDiameter: 0.14,
        divergence: 137.5,
        seatOut: 0.45,
        rupture: 57e6,
      }, 0),
    refused: "supported lower branch and seat pairs",
  },
};
