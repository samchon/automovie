import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeThrowingCircle } from "../../sport/field/AutoMovieArchetypeThrowingCircle";
import { THROWING_CIRCLE_LINE } from "./THROWING_CIRCLE_LINE";
import { THROWING_CIRCLE_SIDES } from "./THROWING_CIRCLE_SIDES";

/**
 * A thin disc about the origin for the shot, the discus or the hammer, or the
 * last stretch of the javelin's runway, which ends at the origin.
 */
export function declareThrowingCircle(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeThrowingCircle.Dimension,
    { event: AutoMovieArchetypeThrowingCircle.Event }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeThrowingCircle.Affordance,
  AutoMovieArchetypeThrowingCircle.Dimension
> {
  const { width, radius, diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeThrowingCircle.Dimension, number>
  >;
  const { event } = dimensions.choices;
  const physics = {
    mass,
    material: "composite",
    acoustic: "stone",
  } as const;
  if (event === "javelin")
    return {
      id,
      name: `${event} throwing runway`,
      dimensions,
      parts: [
        {
          id: "runway",
          color: "#b5553a",
          shape: {
            type: "box",
            width,
            height: THROWING_CIRCLE_LINE,
            depth: 4 * width,
          },
        },
      ],
      connections: [
        {
          parent: { part: null },
          child: { part: "runway", align: { y: "min", z: "max" } },
        },
      ],
      sites: [
        { id: "arc", kind: "surface", at: { part: null }, width, depth: radius },
      ],
      physics,
    };
  return {
    id,
    name: `${event} throwing circle`,
    dimensions,
    parts: [
      {
        id: "circle",
        color: "#9a9ea3",
        shape: {
          type: "tube",
          segments: THROWING_CIRCLE_SIDES,
          stations: [
            { y: 0, outer: diameter / 2 },
            { y: THROWING_CIRCLE_LINE, outer: diameter / 2 },
          ],
        },
      },
    ],
    connections: [{ parent: { part: null }, child: { part: "circle" } }],
    sites: [
      {
        id: "circle",
        kind: "surface",
        at: { part: null },
        width: diameter,
        depth: diameter,
      },
    ],
    physics,
  };
}
