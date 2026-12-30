import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { MATCH_HEAD } from "./MATCH_HEAD";
import { TABLETOP_SOCIAL_PROPS_COLORS } from "./TABLETOP_SOCIAL_PROPS_COLORS";

/**
 * One match lying along `+Z`, its axis at the height `y` over its `place` on the
 * floor: a square stick and a rounded head on the stick's `+Z` end.
 */
export function declareMatch<D extends string = never>(
  stick: string,
  head: string,
  place: Pick<
    IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension | D>,
    "spread"
  >,
  y: Value,
  colors: AutoMovieArchetypeTabletopSocialProps.IColored["colors"],
  profile: AutoMovieArchetypeTabletopSocialProps.IMatched["head"] = MATCH_HEAD,
): Readonly<{
  parts: readonly Node<IAutoMovieModelElement>[];
  connections: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension | D>[];
}> {
  const painted = { ...TABLETOP_SOCIAL_PROPS_COLORS, ...colors };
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
        color: painted.stick,
        roughness: SURFACE_ROUGHNESS.sawnWood,
      },
      {
        id: head,
        shape: {
          type: "tube",
          stations: profile.map(({ along, out }) => ({
            y: scaled(along, headLength),
            outer: scaled(scaled<never>(0.5, out), headDiameter),
          })),
        },
        color: painted.head,
        roughness: SURFACE_ROUGHNESS.strikingSurface,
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
type Dimension = AutoMovieArchetypeTabletopSocialProps.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;
