import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { TABLETOP_SOCIAL_PROPS_COLORS } from "./TABLETOP_SOCIAL_PROPS_COLORS";

/**
 * A card lying flat with its underside at a height, its long edges along `+Z` and
 * its printed back up.
 *
 * @param card The id of the card.
 * @param back The id of its back.
 * @param colors The colors of a card's face and of its back.
 * @param height How high it lies, on the floor when absent.
 */
export function declareCard(
  card: string,
  back: string,
  colors: AutoMovieArchetypeTabletopSocialProps.IColored["colors"],
  height: Value = 0,
): {
  parts: readonly Node<IAutoMovieModelElement>[];
  connections: readonly Node<IAutoMovieModelConnection>[];
} {
  const painted = { ...TABLETOP_SOCIAL_PROPS_COLORS, ...colors };
  const cardWidth = { dimension: "cardWidth" } as const;
  const cardLength = { dimension: "cardLength" } as const;
  const thickness = { dimension: "cardThickness" } as const;
  const corner = { dimension: "corner" } as const;

  /** The card's outline, inset from every edge, its corners cut off. */
  const outline = (inset: Value): readonly Corner[] => {
    const halfWidth = difference(scaled(0.5, cardWidth), inset);
    const halfLength = difference(scaled(0.5, cardLength), inset);
    const across = difference(halfWidth, corner);
    const along = difference(halfLength, corner);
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
    parts: [
      {
        id: card,
        shape: { type: "extrusion", outer: outline(0), depth: thickness },
        color: painted.face,
      },
      {
        id: back,
        shape: { type: "sheet", outline: outline({ dimension: "margin" }) },
        color: painted.back,
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: height },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        // Laid flat, its own +Z points down.
        child: { part: card, align: { z: "max" } },
      },
      {
        parent: {
          part: null,
          offset: { y: sum(height, thickness) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: -1, y: 0, z: 0 } },
        },
        child: { part: back },
      },
    ],
  };
}
type Dimension = AutoMovieArchetypeTabletopSocialProps.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Corner = Readonly<{ x: Value; y: Value }>;

type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;
