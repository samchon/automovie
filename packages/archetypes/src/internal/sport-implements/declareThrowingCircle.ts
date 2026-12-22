import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";
import { THROWING_CIRCLE_SIDES } from "./THROWING_CIRCLE_SIDES";

/**
 * A thin disc about the origin for the shot, the discus or the hammer, or the
 * last stretch of the javelin's runway, which ends at the origin.
 */
export function declareThrowingCircle(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeThrowingCircle.Dimension>,
  params: AutoMovieArchetypeThrowingCircle.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeThrowingCircle.Affordance,
  AutoMovieArchetypeThrowingCircle.Dimension
> {
  const width = { dimension: "width" } as const;
  const radius = { dimension: "radius" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const { event } = params;
  const physics = {
    mass,
    material: "composite",
    acoustic: "stone",
  } as const;
  if (event === "javelin") {
    const run = ({ operator: "*", left: width, right: 4 } as const);
    return {
      type: "model",
      location: params.location,
      id: params.id ?? "throwingCircle",
      name: `${event} throwing runway`,
      draw,
      parts: [
        {
          id: "runway",
          color: "#b5553a",
          shape: {
            type: "box",
            width,
            height: params.lineHeight,
            depth: run,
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
        {
          id: "arc",
          kind: "surface",
          at: { part: "runway", align: { y: "max", z: "max" } },
          width,
          depth: radius,
        },
      ],
      physics,
    };
  }
  const outer = ({ operator: "*", left: diameter, right: 1 / 2 } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "throwingCircle",
    name: `${event} throwing circle`,
    draw,
    parts: [
      {
        id: "circle",
        color: "#9a9ea3",
        shape: {
          type: "tube",
          segments: THROWING_CIRCLE_SIDES,
          stations: [
            { y: 0, outer },
            { y: params.lineHeight, outer },
          ],
        },
      },
    ],
    connections: [{ parent: { part: null }, child: { part: "circle" } }],
    sites: [
      {
        id: "circle",
        kind: "surface",
        at: { part: "circle", align: { y: "max" } },
        width: diameter,
        depth: diameter,
      },
    ],
    physics,
  };
}
