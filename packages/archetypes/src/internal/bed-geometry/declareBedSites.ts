import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";

/** One sleeping surface and the two outward facing seats on its long edges. */
export function declareBedSites(
  mattress: string,
  width: IAutoMovieModelDeclaration.IQuantity<"width">,
  length: IAutoMovieModelDeclaration.IQuantity<"length">,
): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<"surface" | "leftSide" | "rightSide">, AutoMovieArchetypeBed.Dimension>[] {
  const half = { operator: "/", left: width, right: 2 } as const;
  return [
    {
      id: "surface",
      kind: "surface",
      at: { part: mattress, align: { y: "max" } },
      width,
      depth: length,
    },
    {
      id: "leftSide",
      kind: "seat",
      at: {
        part: mattress,
        align: { x: "max", y: "max" },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
      },
      width: length,
      depth: half,
    },
    {
      id: "rightSide",
      kind: "seat",
      at: {
        part: mattress,
        align: { x: "min", y: "max" },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      width: length,
      depth: half,
    },
  ];
}
