import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { boxPart } from "../device-parts/boxPart";
import { extrudedPart } from "../device-parts/extrudedPart";
import { rectangleOutline } from "../device-parts/rectangleOutline";

/**
 * An open crate: a floor between two sides and two ends, each end with a grip
 * hole under its lip, and what it holds, which is weighed and not drawn.
 */
export function declareCrate(
  {
    wall,
    hole,
    color,
  }: AutoMovieArchetypeLoad.ICrateBuild & { color: string },
): {
  parts: Node<IAutoMovieModelElement>[];
  connections: Node<IAutoMovieModelConnection>[];
} {
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const endsThickness = scaled<never>(2, wall);
  const inner = difference<Dimension>(length, endsThickness);
  const across = difference<Dimension>(depth, endsThickness);
  // The contents end under the holes, so that fingers pass through.
  const filled = difference<Dimension>(height, sum<never>(wall, sum<never>(hole.drop, hole.height)));
  const opening = rectangleOutline<Dimension>(hole.width, hole.height, {
    x: 0,
    y: difference(scaled(0.5, height), sum<never>(hole.drop, scaled<never>(0.5, hole.height))),
  });
  const sides = [
    ["front", 1],
    ["back", -1],
  ] as const;
  const ends = [
    ["left", 1],
    ["right", -1],
  ] as const;
  return {
    parts: [
      boxPart("crate", inner, wall, across, color),
      ...sides.map(([side]) =>
        boxPart<Dimension>(`side-${side}`, inner, height, wall, color),
      ),
      ...ends.map(([side]) =>
        extrudedPart<Dimension>(
          `end-${side}`,
          rectangleOutline<Dimension>(depth, height),
          wall,
          color,
          [opening],
        ),
      ),
      {
        ...boxPart<Dimension>("contents", inner, filled, across, color),
        enabled: { operator: ">", left: { dimension: "load" }, right: 0 },
        mass: { dimension: "load" },
        opacity: 0,
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "crate", align: { y: "min" } } },
      ...sides.map(([side, sign]): Node<IAutoMovieModelConnection> => ({
        parent: { part: null, offset: { z: scaled(scaled<never>(0.5, sign), depth) } },
        child: {
          part: `side-${side}`,
          align: { y: "min", z: sign === 1 ? "max" : "min" },
        },
      })),
      ...ends.map(([side, sign]): Node<IAutoMovieModelConnection> => ({
        // Turned so that the board's thickness lies along the crate's length.
        parent: {
          part: null,
          offset: { x: scaled(scaled<never>(0.5, sign), length) },
          turn: { y: scaled<never>(90, sign) },
        },
        child: { part: `end-${side}`, align: { y: "min", z: "max" } },
      })),
      {
        parent: { part: "crate", align: { y: "max" } },
        child: { part: "contents", align: { y: "min" } },
      },
    ],
  };
}
type Dimension = AutoMovieArchetypeLoad.Dimension;

type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
