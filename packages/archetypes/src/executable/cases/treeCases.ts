import { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import type { IArchetypeCase } from "./IArchetypeCase";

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

/** The oak and the fir, and a branch count that is not a count. */
export const treeCases: Readonly<Record<string, IArchetypeCase>> = {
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
