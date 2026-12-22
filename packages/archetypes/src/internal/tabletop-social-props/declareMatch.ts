import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeTabletopSocialProps.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

/** The head's profile from the stick to its tip: shares of length and radius. */
const HEAD: readonly (readonly [along: number, out: number])[] = [
  [0, 0.7],
  [0.25, 1],
  [0.6, 0.95],
  [0.85, 0.65],
  [1, 0.3],
];

/**
 * One match lying along `+Z`, its axis at the height `y` over its `place` on the
 * floor: a square stick and a rounded head on the stick's `+Z` end.
 */
export function declareMatch(
  stick: string,
  head: string,
  place: Pick<
    IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>,
    "spread"
  >,
  y: Value,
): Readonly<{
  parts: readonly Node<IAutoMovieModelElement>[];
  connections: readonly Node<IAutoMovieModelConnection>[];
}> {
  const stickLength = { dimension: "stickLength" } as const;
  const stickWidth = { dimension: "stickWidth" } as const;
  const headLength = { dimension: "headLength" } as const;
  const headDiameter = { dimension: "headDiameter" } as const;
  const joinZ = difference(scaled(0.5, stickLength), headLength);
  return {
    parts: [
      {
        id: stick,
        shape: {
          type: "box",
          width: stickWidth,
          height: stickWidth,
          depth: difference(stickLength, headLength),
        },
        color: "#d8b37a",
      },
      {
        id: head,
        shape: {
          type: "tube",
          segments: 12,
          stations: HEAD.map(([along, out]) => ({
            y: scaled(along, headLength),
            outer: scaled(0.5 * out, headDiameter),
          })),
        },
        color: "#7d1f1a",
      },
    ],
    connections: [
      {
        parent: { part: null, ...place, offset: { y, z: joinZ } },
        child: { part: stick, align: { z: "max" } },
      },
      {
        parent: {
          part: null,
          ...place,
          offset: { y, z: joinZ },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        child: { part: head, align: { y: "min" } },
      },
    ],
  };
}
