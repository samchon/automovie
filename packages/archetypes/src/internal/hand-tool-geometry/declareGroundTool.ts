import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { LongImplementDrawDimension as Dimension } from "./LongImplementDrawDimension";

/** Bind the bare grip to the shaft above the head and below any crossbar. */
export function declareGroundTool(
  head: { height: number; depth: number; color: string; density: number },
  drop = 0,
): {
  parts: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>[];
  connections: readonly IAutoMovieModelConnection[];
  sites: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<"face" | "shaft">, Dimension>[];
} {
  const { height, depth, color, density } = head;
  const width = { dimension: "width" } as const;
  const shaftDiameter = { dimension: "shaftDiameter" } as const;
  const radius = { operator: "*", left: 0.5, right: shaftDiameter } as const;
  const top = { operator: "-", left: { dimension: "length" }, right: drop } as const;
  return {
    parts: [
      { id: "head", shape: { type: "box", width, height, depth }, color, density },
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius,
          from: { part: "head", align: { y: "max" } },
          to: { part: null, offset: { y: top } },
        },
        color: "#b98d5b",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "head", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "head",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
        width,
      },
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "shaft",
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "two-hand",
        aperture: shaftDiameter,
        length: { operator: "-", left: top, right: height },
      },
    ],
  };
}
