import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeTabletopSocialProps.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Corner = Readonly<{ x: Value; y: Value }>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

/** A card's cut corners and its back's white margin, as shares of its width. */
const CORNER: number = 0.05;
const MARGIN: number = 0.05;

/**
 * Cards lying flat one on another from the floor up, their long edges along
 * `+Z` and their backs up: `card0` is the lowest and `back0` its back.
 *
 * @param cards How many cards lie in the stack.
 */
export function declareStackedCards(cards: number): {
  parts: readonly Node<IAutoMovieModelElement>[];
  connections: readonly Node<IAutoMovieModelConnection>[];
} {
  const cardWidth = { dimension: "cardWidth" } as const;
  const cardLength = { dimension: "cardLength" } as const;
  const card = { dimension: "cardThickness" } as const;
  const order: readonly number[] = Array.from({ length: cards }, (_, i) => i);

  /** The card's outline, inset from every edge by a share of its width. */
  const outline = (inset: number): readonly Corner[] => {
    const halfWidth = scaled(0.5 - inset, cardWidth);
    const halfLength = difference(
      scaled(0.5, cardLength),
      scaled(inset, cardWidth),
    );
    const across = scaled(0.5 - inset - CORNER, cardWidth);
    const along = difference(halfLength, scaled(CORNER, cardWidth));
    return [
      { x: scaled(-1, across), y: scaled(-1, halfLength) },
      { x: across, y: scaled(-1, halfLength) },
      { x: halfWidth, y: scaled(-1, along) },
      { x: halfWidth, y: along },
      { x: across, y: halfLength },
      { x: scaled(-1, across), y: halfLength },
      { x: scaled(-1, halfWidth), y: along },
      { x: scaled(-1, halfWidth), y: scaled(-1, along) },
    ];
  };
  return {
    parts: order.flatMap((i): Node<IAutoMovieModelElement>[] => [
      {
        id: `card${i}`,
        shape: { type: "extrusion", outer: outline(0), depth: card },
        color: "#f3efe4",
      },
      {
        id: `back${i}`,
        shape: { type: "sheet", outline: outline(MARGIN) },
        color: "#7a1f2b",
      },
    ]),
    connections: order.flatMap((i): Node<IAutoMovieModelConnection>[] => [
      {
        parent: {
          part: null,
          offset: { y: scaled(i, card) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        // Laid flat, its own +Z points down.
        child: { part: `card${i}`, align: { z: "max" } },
      },
      {
        parent: {
          part: null,
          offset: { y: scaled(i + 1, card) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: -1, y: 0, z: 0 } },
        },
        child: { part: `back${i}` },
      },
    ]),
  };
}
